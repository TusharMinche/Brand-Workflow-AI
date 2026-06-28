import { z } from "zod";
import { PLATFORMS, TONES } from "../types";

/**
 * Runtime validation for the campaign brief and every agent's JSON output.
 * The orchestrator validates each agent's response against these so a
 * malformed LLM response fails loudly and early (and the n8n path is validated
 * against the same shapes).
 */

export const campaignInputSchema = z.object({
  brandName: z.string().min(1, "Brand name is required").max(120),
  campaignGoal: z.string().min(1, "Campaign goal is required").max(600),
  targetAudience: z.string().min(1, "Target audience is required").max(600),
  platform: z.enum(PLATFORMS),
  tone: z.enum(TONES),
});

export const researchSchema = z.object({
  competitorAnalysis: z.array(z.string()).min(1),
  campaignAngle: z.string().min(1),
  suggestedMessaging: z.array(z.string()).min(1),
});

export const copySchema = z.object({
  linkedin: z.string().min(1),
  twitter: z.string().min(1),
  instagram: z.string().min(1),
  email: z.string().min(1),
  cta: z.string().min(1),
  hashtags: z.array(z.string()).min(1),
});

export const imagePromptSchema = z.object({
  heroImage: z.string().min(1),
  instagramImage: z.string().min(1),
  productPhotography: z.string().min(1),
});

export const qaSchema = z.object({
  toneConsistency: z.string().min(1),
  grammar: z.string().min(1),
  brandAlignment: z.string().min(1),
  missingInfo: z.array(z.string()),
  score: z.number().int().min(1).max(10),
  summary: z.string().min(1),
});

export const campaignResultSchema = z.object({
  research: researchSchema,
  copy: copySchema,
  imagePrompts: imagePromptSchema,
  qa: qaSchema,
  heroImageUrl: z.string().url().optional(),
});

export type ValidatedInput = z.infer<typeof campaignInputSchema>;
