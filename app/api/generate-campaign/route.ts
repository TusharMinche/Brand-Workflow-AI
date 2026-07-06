import { NextResponse } from "next/server";
import { campaignInputSchema } from "@/lib/agents/schemas";
import { runDirect } from "@/lib/agents/orchestrator";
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
 * Always runs the in-app direct orchestrator (Research → Copy + Image in
 * parallel → QA). n8n has been removed — direct mode is faster, fully
 * self-contained, and avoids the 55 s webhook timeout that was eating into
 * Vercel's 60 s budget before falling back anyway.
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

  // 2. Direct mode — the only mode.
  try {
    const result = await runDirect(input);
    return NextResponse.json({ ok: true, mode: "direct", result });
  } catch (err) {
    console.error("[generate-campaign] orchestration failed:", err);
    const msg = err instanceof Error ? err.message : "Generation failed";
    const { rateLimited, retryAfter } = detectRateLimit(msg);
    return NextResponse.json(
      { ok: false, mode: "direct", error: msg, rateLimited, retryAfter },
      { status: 500 },
    );
  }
}
