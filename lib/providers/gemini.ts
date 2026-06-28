import { GoogleGenerativeAI } from "@google/generative-ai";
import type { LLMProvider } from "./types";

/**
 * Gemini provider (default). Uses native JSON mode (responseMimeType) so the
 * model is constrained to emit a single JSON object — no markdown fences.
 */
export function createGeminiProvider(): LLMProvider {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to .env.local (or switch AI_PROVIDER).",
    );
  }
  const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const client = new GoogleGenerativeAI(apiKey);

  return {
    name: `gemini:${modelName}`,
    async generateJSON({ system, user, temperature = 0.7 }) {
      const model = client.getGenerativeModel({
        model: modelName,
        systemInstruction: system,
        generationConfig: {
          responseMimeType: "application/json",
          temperature,
        },
      });
      const res = await model.generateContent(user);
      return res.response.text();
    },
  };
}
