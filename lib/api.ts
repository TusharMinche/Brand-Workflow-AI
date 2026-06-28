import type { CampaignInput, CampaignResponse } from "./types";

/**
 * Single data-source seam for campaign generation. Calls the dual-mode API
 * route, which runs the squad via n8n (if configured) or the in-app
 * orchestrator. Always resolves to a CampaignResponse — network/parse failures
 * are normalized into `{ ok: false, error }` so the UI's error path handles them.
 */
export async function fetchCampaign(
  input: CampaignInput,
): Promise<CampaignResponse> {
  try {
    const res = await fetch("/api/generate-campaign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as CampaignResponse;
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        mode: data?.mode ?? "direct",
        error: data?.error ?? `Request failed (${res.status})`,
        rateLimited: data?.rateLimited,
        retryAfter: data?.retryAfter,
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      mode: "direct",
      error: "Could not reach the server. Check your connection and try again.",
    };
  }
}
