import { z } from "zod";
import type { CampaignInput, CampaignResult } from "../types";
import { getProvider, type LLMProvider } from "../providers";
import { buildHeroImageUrl } from "../image";
import {
  researchSystem,
  researchUser,
  copySystem,
  copyUser,
  imageSystem,
  imageUser,
  qaSystem,
  qaUser,
} from "./prompts";
import {
  researchSchema,
  copySchema,
  imagePromptSchema,
  qaSchema,
} from "./schemas";

/**
 * Tolerantly extract a JSON object from a model response. Providers run in JSON
 * mode, but this strips stray code fences / prose as a safety net.
 *
 * Sanitization step: some LLMs embed raw control characters (U+0000–U+001F,
 * excluding \t \n \r) inside JSON string values, which is valid prose but
 * illegal JSON — the source of the "Bad control character in string literal"
 * parse error seen on Vercel. We also normalise Windows line-endings (\r\n)
 * to \n so the JSON extractor works correctly on any OS.
 */
function sanitizeRaw(raw: string): string {
  return (
    raw
      // Normalize Windows line-endings before further processing
      .replace(/\r\n/g, "\n")
      // Strip any lone \r that wasn't part of a \r\n pair
      .replace(/\r/g, "")
      // Remove ASCII control characters that are illegal inside JSON strings
      // (U+0000–U+001F) EXCEPT for \t (0x09), \n (0x0A) which are fine at the
      // top level and will be handled by JSON.parse.
      // eslint-disable-next-line no-control-regex
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
  );
}

function parseJSON(raw: string): unknown {
  const trimmed = sanitizeRaw(raw).trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Model did not return valid JSON");
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Retry transient LLM failures (rate limits / overload) with exponential
 * backoff. Free-tier models (Gemini, OpenRouter) frequently return 429/503
 * under burst, so this is what makes the 4-agent chain reliable.
 */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable =
        /\b(429|500|502|503)\b|rate.?limit|overloaded|high demand|temporarily|unavailable/i.test(
          msg,
        );
      if (!retryable || i === attempts - 1) throw err;
      // Keep backoff tight on Vercel (60s hard limit): 500ms then 1s.
      await sleep(500 * 2 ** i);
    }
  }
  throw lastErr;
}

/**
 * Convert snake_case → camelCase for a single key.
 * e.g. "campaign_angle" → "campaignAngle"
 */
function snakeToCamel(s: string): string {
  return s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

/**
 * Recursively normalize all object keys from snake_case to camelCase.
 *
 * LLMs are inconsistent: sometimes they return `campaign_angle`, sometimes
 * `campaignAngle`, sometimes both in the same response. This runs before Zod
 * validation so the schema always sees the camelCase keys it expects.
 * Array items and primitives are passed through unchanged.
 */
function normalizeKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeKeys);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        snakeToCamel(k),
        normalizeKeys(v),
      ]),
    );
  }
  return value;
}

/** Run one agent: call the LLM (with retry), parse, validate against its schema. */
async function runAgent<T>(
  provider: LLMProvider,
  agent: string,
  system: string,
  user: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const raw = await withRetry(() => provider.generateJSON({ system, user }));
  let parsed: unknown;
  try {
    parsed = normalizeKeys(parseJSON(raw));
  } catch (err) {
    const snippet = raw.length > 200 ? raw.slice(0, 200) + "…" : raw;
    throw new Error(
      `${agent} returned malformed JSON (${err instanceof Error ? err.message : "parse error"}). Got: ${snippet}`,
    );
  }

  // Some models wrap their output in a single-key envelope such as
  // { "research": { ... } } or { "data": { ... } } or { "result": { ... } }.
  // Try the unwrapped value first, fall back to the outer object.
  function tryParse(candidate: unknown) {
    const r = schema.safeParse(candidate);
    if (r.success) return r;
    // If the candidate is an object with exactly one value that is itself an
    // object, try that inner object (one level of envelope unwrapping).
    if (candidate !== null && typeof candidate === "object" && !Array.isArray(candidate)) {
      const values = Object.values(candidate as Record<string, unknown>);
      if (values.length === 1 && typeof values[0] === "object" && values[0] !== null) {
        return schema.safeParse(normalizeKeys(values[0]));
      }
    }
    return r;
  }

  const result = tryParse(parsed);
  if (!result.success) {
    // Log the full parsed object to Railway/server console so we can debug
    // which keys the LLM actually returned without having to redeploy.
    console.error(
      `[${agent}] validation failed. Parsed object:`,
      JSON.stringify(parsed, null, 2),
    );
    throw new Error(
      `${agent} output failed validation: ${result.error.issues
        .map((i) => i.path.join(".") + " " + i.message)
        .join("; ")}`,
    );
  }
  return result.data;
}

/**
 * In-app orchestration of the 4-agent chain, optimised for Vercel's 60 s limit.
 *
 * Execution topology (arrows = data dependency):
 *
 *   Research → ┬→ Copywriting Agent ─────────────────────┐
 *              │                                          ↓
 *              └→ Image Prompt Agent ──────────────────→ QA Agent
 *
 * Copy and Image run concurrently via Promise.all after Research completes.
 * This eliminates one full serial LLM round-trip (~15-20 s) from the critical
 * path, keeping the total well under 60 s on free-tier models.
 */
export async function runDirect(input: CampaignInput): Promise<CampaignResult> {
  const provider = getProvider();

  // ── Stage 1: Research (serial — everything depends on this) ──────────────
  const research = await runAgent(
    provider,
    "Research Agent",
    researchSystem,
    researchUser(input),
    researchSchema,
  );

  // ── Stage 2: Copy + Image in parallel (neither depends on the other) ─────
  const [copy, imagePrompts] = await Promise.all([
    runAgent(
      provider,
      "Copywriting Agent",
      copySystem,
      copyUser(input, research),
      copySchema,
    ),
    runAgent(
      provider,
      "Image Prompt Agent",
      imageSystem,
      imageUser(input, research),
      imagePromptSchema,
    ),
  ]);

  // ── Stage 3: QA (serial — reviews the complete campaign) ─────────────────
  const qa = await runAgent(
    provider,
    "QA Agent",
    qaSystem,
    qaUser(input, research, copy, imagePrompts),
    qaSchema,
  );

  return {
    research,
    copy,
    imagePrompts,
    qa,
    // Pure URL construction — no network call here. Image is generated by
    // Pollinations when the browser fetches the URL during render.
    heroImageUrl: buildHeroImageUrl(imagePrompts.heroImage),
  };
}
