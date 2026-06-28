import type { CampaignInput, CampaignResult } from "./types";
import { campaignResultSchema } from "./agents/schemas";
import { buildHeroImageUrl } from "./image";

/** n8n mode is active only when a webhook URL is configured. */
export function isN8nConfigured(): boolean {
  return Boolean(process.env.N8N_WEBHOOK_URL);
}

/**
 * Forward the brief to the n8n workflow and validate the response against the
 * same schema the direct orchestrator produces. The n8n workflow may wrap its
 * output (e.g. `[{ json: {...} }]` or `{ result: {...} }`), so we normalize
 * common shapes before validating.
 */
export async function runViaN8n(input: CampaignInput): Promise<CampaignResult> {
  const url = process.env.N8N_WEBHOOK_URL!;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    // n8n + 4 LLM calls can be slow; cap it so we can fall back.
    signal: AbortSignal.timeout(55_000),
  });

  if (!res.ok) {
    throw new Error(`n8n webhook responded ${res.status}`);
  }

  const data: unknown = await res.json();
  const parsed = campaignResultSchema.parse(normalize(data));
  // Compute the hero image URL here (instead of in n8n) so the n8n workflow
  // stays focused on agent orchestration and both modes produce identical
  // CampaignResult shapes.
  return {
    ...parsed,
    heroImageUrl: parsed.heroImageUrl ?? buildHeroImageUrl(parsed.imagePrompts.heroImage),
  };
}

/** Unwrap the common n8n response envelopes down to the CampaignResult shape. */
function normalize(data: unknown): unknown {
  let d = data;
  if (Array.isArray(d)) d = d[0];
  if (d && typeof d === "object") {
    const obj = d as Record<string, unknown>;
    if ("json" in obj) d = obj.json;
    else if ("result" in obj) d = obj.result;
    else if ("data" in obj) d = obj.data;
  }
  return d;
}
