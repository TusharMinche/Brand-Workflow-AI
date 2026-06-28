import type { LLMProvider } from "./types";
import { createGeminiProvider } from "./gemini";
import { createOpenAIProvider } from "./openai";
import { createOpenRouterProvider } from "./openrouter";

export type { LLMProvider, GenerateOptions } from "./types";

/**
 * Resolve the active LLM provider from AI_PROVIDER (default: openrouter).
 * This is the single switch that makes the provider swappable.
 */
export function getProvider(): LLMProvider {
  const provider = (process.env.AI_PROVIDER || "openrouter").toLowerCase();
  switch (provider) {
    case "openrouter":
      return createOpenRouterProvider();
    case "openai":
      return createOpenAIProvider();
    case "gemini":
      return createGeminiProvider();
    default:
      throw new Error(
        `Unknown AI_PROVIDER "${provider}". Use "openrouter", "gemini", or "openai".`,
      );
  }
}
