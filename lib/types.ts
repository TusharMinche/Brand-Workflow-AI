/**
 * Shared domain types for BrandFlow AI.
 *
 * These describe the contract between the form, the API route, the agent
 * orchestrator, and the n8n workflow. The Zod schemas in `lib/agents/schemas.ts`
 * are the runtime source of truth; these types mirror them for the UI layer.
 */

export const PLATFORMS = [
  "LinkedIn",
  "Twitter / X",
  "Instagram",
  "Multi-channel",
] as const;
export type Platform = (typeof PLATFORMS)[number];

export const TONES = [
  "Professional",
  "Playful",
  "Bold",
  "Friendly",
  "Luxury",
  "Technical",
] as const;
export type Tone = (typeof TONES)[number];

/** The campaign brief submitted from the dashboard form. */
export interface CampaignInput {
  brandName: string;
  campaignGoal: string;
  targetAudience: string;
  platform: Platform;
  tone: Tone;
}

/** Output of the Research Agent. */
export interface ResearchOutput {
  competitorAnalysis: string[];
  campaignAngle: string;
  suggestedMessaging: string[];
}

/** Output of the Copywriting Agent. */
export interface CopyOutput {
  linkedin: string;
  twitter: string;
  instagram: string;
  email: string;
  cta: string;
  hashtags: string[];
}

/** Output of the Image Prompt Agent. */
export interface ImagePromptOutput {
  heroImage: string;
  instagramImage: string;
  productPhotography: string;
}

/** Output of the QA Agent. */
export interface QAOutput {
  toneConsistency: string;
  grammar: string;
  brandAlignment: string;
  missingInfo: string[];
  score: number; // 1-10
  summary: string;
}

/** The complete campaign returned by the API. */
export interface CampaignResult {
  research: ResearchOutput;
  copy: CopyOutput;
  imagePrompts: ImagePromptOutput;
  qa: QAOutput;
  /**
   * URL of a hero image generated from `imagePrompts.heroImage`. Optional so
   * older/external orchestrators that only produce prompts still validate.
   * Browser fetches this lazily — it's free Pollinations.ai, no API key.
   */
  heroImageUrl?: string;
}

/** Which orchestrator produced the result — surfaced in the UI for transparency. */
export type OrchestrationMode = "n8n" | "direct";

export interface CampaignResponse {
  ok: boolean;
  mode: OrchestrationMode;
  result?: CampaignResult;
  error?: string;
  /** Set when the failure is a provider rate limit (429 / daily quota / overload). */
  rateLimited?: boolean;
  /** ISO timestamp when the rate limit is expected to clear, if known. */
  retryAfter?: string;
}

/** The four agents, in execution order. Drives the workflow timeline UI. */
export const AGENT_STEPS = [
  {
    id: "research",
    name: "Research Agent",
    description: "Competitor analysis & campaign angle",
  },
  {
    id: "copy",
    name: "Copywriting Agent",
    description: "Platform-native copy & CTAs",
  },
  {
    id: "image",
    name: "Image Prompt Agent",
    description: "Visual direction & prompts",
  },
  {
    id: "qa",
    name: "QA Agent",
    description: "Brand alignment & scoring",
  },
] as const;

export type AgentId = (typeof AGENT_STEPS)[number]["id"];
export type AgentStatus = "pending" | "running" | "completed" | "error";
