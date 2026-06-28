/**
 * Image generation via Pollinations.ai.
 *
 * Why Pollinations: it's a "URL = image" service. We construct a URL, the
 * browser fetches it, Pollinations generates the image on first request. This
 * means *zero* backend latency — our /api/generate-campaign route can return
 * the URL immediately and the image generation happens during the browser
 * render. Vercel's 60s function cap is unaffected.
 *
 * No API key, no signup. The trade-off is FLUX-Schnell-tier quality and
 * occasional rate-limited slowness on the public endpoint.
 */

const POLLINATIONS_BASE = "https://image.pollinations.ai/prompt/";

/**
 * Stable 32-bit FNV-1a hash of a string. Used as the image seed so the same
 * prompt always returns the same image (cache-friendly + reproducible demos).
 */
function seedFromPrompt(prompt: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < prompt.length; i++) {
    h ^= prompt.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h % 1_000_000;
}

export interface BuildImageUrlOptions {
  width?: number;
  height?: number;
  /** Pollinations model id, e.g. "flux" (default) or "turbo". */
  model?: string;
}

/**
 * Build a Pollinations URL for a hero image (default 1280x720, FLUX).
 * Pure URL construction — no network call here.
 */
export function buildHeroImageUrl(
  prompt: string,
  opts: BuildImageUrlOptions = {},
): string {
  const { width = 1280, height = 720, model = "flux" } = opts;
  const params = new URLSearchParams({
    width: String(width),
    height: String(height),
    nologo: "true",
    model,
    seed: String(seedFromPrompt(prompt)),
  });
  return `${POLLINATIONS_BASE}${encodeURIComponent(prompt)}?${params.toString()}`;
}
