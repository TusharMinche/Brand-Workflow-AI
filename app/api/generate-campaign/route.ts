import { NextResponse } from "next/server";
import { campaignInputSchema } from "@/lib/agents/schemas";
import { runDirect } from "@/lib/agents/orchestrator";
import { isN8nConfigured, runViaN8n } from "@/lib/n8n";
import type { CampaignResponse } from "@/lib/types";

/**
 * Inspect a provider error and decide if it's a rate-limit / quota issue.
 * Covers OpenRouter (429 free-tier daily), Gemini (quota exceeded),
 * OpenAI (rate_limit_exceeded), and generic "too many requests".
 */
function detectRateLimit(msg: string): {
  rateLimited: boolean;
  retryAfter?: string;
} {
  const rateLimited =
    /\b429\b|rate.?limit|quota.*exceed|too many requests|free-models-per-day/i.test(
      msg,
    );
  if (!rateLimited) return { rateLimited: false };

  // OpenRouter includes the precise reset time in its error metadata. Use it
  // when present — otherwise default to the next UTC midnight (when daily
  // free-tier quotas reset for all the providers we use).
  const resetMatch = msg.match(/"X-RateLimit-Reset"\s*:\s*"?(\d{10,13})"?/);
  let retryAfter: string;
  if (resetMatch) {
    const n = Number(resetMatch[1]);
    const ms = n > 1e12 ? n : n * 1000; // tolerate seconds vs ms
    retryAfter = new Date(ms).toISOString();
  } else {
    const next = new Date();
    next.setUTCHours(24, 0, 0, 0);
    retryAfter = next.toISOString();
  }
  return { rateLimited: true, retryAfter };
}

// LLM calls run on Node, and the 4-agent chain can take a while.
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/generate-campaign
 *
 * Dual-mode orchestration:
 *   1. If N8N_WEBHOOK_URL is set → try the n8n workflow (showcase mode).
 *   2. On any n8n failure, or if it's not configured → run the in-app
 *      orchestrator (direct mode). This keeps the live deployment working even
 *      when n8n is unavailable (e.g. Render free-tier asleep, or on Vercel).
 */
export async function POST(req: Request): Promise<NextResponse<CampaignResponse>> {
  // 1. Validate the brief.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, mode: "direct", error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  const parsed = campaignInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        mode: "direct",
        error: parsed.error.issues.map((i) => i.message).join("; "),
      },
      { status: 400 },
    );
  }
  const input = parsed.data;

  // 2. n8n mode (with graceful fallback).
  if (isN8nConfigured()) {
    try {
      const result = await runViaN8n(input);
      return NextResponse.json({ ok: true, mode: "n8n", result });
    } catch (err) {
      console.warn(
        "[generate-campaign] n8n failed, falling back to direct mode:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  // 3. Direct mode.
  try {
    const result = await runDirect(input);
    return NextResponse.json({ ok: true, mode: "direct", result });
  } catch (err) {
    console.error("[generate-campaign] direct orchestration failed:", err);
    const msg = err instanceof Error ? err.message : "Generation failed";
    const { rateLimited, retryAfter } = detectRateLimit(msg);
    return NextResponse.json(
      { ok: false, mode: "direct", error: msg, rateLimited, retryAfter },
      { status: 500 },
    );
  }
}
