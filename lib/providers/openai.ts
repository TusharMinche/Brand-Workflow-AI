import type { LLMProvider } from "./types";

/**
 * OpenAI provider. Implemented with plain fetch (no SDK dependency) using the
 * Chat Completions JSON mode. This is the "swap target" — set AI_PROVIDER=openai
 * and OPENAI_API_KEY and everything else works unchanged.
 */
export function createOpenAIProvider(): LLMProvider {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not set. Add it to .env.local (or switch AI_PROVIDER).",
    );
  }
  const modelName = process.env.OPENAI_MODEL || "gpt-4o-mini";

  return {
    name: `openai:${modelName}`,
    async generateJSON({ system, user, temperature = 0.7 }) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          temperature,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      if (!res.ok) {
        const detail = await res.text();
        throw new Error(`OpenAI API error ${res.status}: ${detail}`);
      }
      const data = await res.json();
      return data.choices?.[0]?.message?.content ?? "";
    },
  };
}
