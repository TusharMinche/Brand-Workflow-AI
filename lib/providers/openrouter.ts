import type { LLMProvider } from "./types";

/**
 * OpenRouter provider — OpenAI-compatible gateway to many models, including
 * free ones (e.g. "openai/gpt-oss-120b:free"). Great for a portfolio demo with
 * no billing.
 *
 * We deliberately do NOT request `response_format: json_object` here: free /
 * open models vary in support and some reject it outright. Instead we rely on
 * the strict JSON contract baked into every agent prompt plus the orchestrator's
 * JSON extractor (which tolerates any leading reasoning text or fences). We also
 * leave reasoning disabled — agents are single-shot structured generators, so
 * reasoning would only add latency and risk polluting the output.
 */
export function createOpenRouterProvider(): LLMProvider {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENROUTER_API_KEY is not set. Add it to .env.local (or switch AI_PROVIDER).",
    );
  }
  const modelName = process.env.OPENROUTER_MODEL || "openai/gpt-oss-20b:free";

  return {
    name: `openrouter:${modelName}`,
    async generateJSON({ system, user, temperature = 0.7 }) {
      const res = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            // Optional attribution headers OpenRouter uses for app rankings.
            "HTTP-Referer": "https://brandflow-ai.vercel.app",
            "X-Title": "BrandFlow AI",
          },
          body: JSON.stringify({
            model: modelName,
            temperature,
            // Generous output budget. Reasoning models (e.g. gpt-oss) burn
            // hundreds of tokens on internal thinking before emitting the
            // structured JSON; without headroom the JSON gets truncated.
            max_tokens: 4000,
            // Force valid JSON syntax at the encoder level. Eliminates the
            // common "missing comma between array elements" / unescaped-quote
            // failures we'd otherwise have to repair post-hoc.
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
          }),
        },
      );

      if (!res.ok) {
        const detail = await res.text();
        throw new Error(`OpenRouter API error ${res.status}: ${detail}`);
      }

      const data = await res.json();
      const msg = data.choices?.[0]?.message;
      // Reasoning models may populate `reasoning` instead of `content` when
      // they decide the structured JSON belongs in their think-track. Fall
      // back so a stray reasoning response doesn't blow up the chain.
      const content = msg?.content?.trim() || msg?.reasoning?.trim();
      if (!content) {
        throw new Error("OpenRouter returned an empty response");
      }
      return content;
    },
  };
}
