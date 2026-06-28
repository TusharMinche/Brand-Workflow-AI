import type { CampaignResult } from "./types";
import { buildHeroImageUrl } from "./image";

/**
 * Deterministic mock campaign used during UI development (Phase 2) and as a
 * design reference. Phase 4 swaps the data source in `lib/api.ts`; this file
 * stays as a fixture for fast, offline UI iteration.
 */
const MOCK_HERO_PROMPT =
  "A serene, minimalist workspace bathed in soft morning light, a single laptop showing a clean uncluttered interface, muted sage and warm beige palette, shallow depth of field, calm and confident mood, editorial product photography, 16:9.";

export const MOCK_RESULT: CampaignResult = {
  research: {
    competitorAnalysis: [
      "Notion leans on community-led growth and templates, but onboarding overwhelms non-technical teams.",
      "Coda competes on power-user flexibility yet struggles to communicate a simple core value prop.",
      "ClickUp floods users with features; positioning around 'one app to replace them all' creates choice paralysis.",
    ],
    campaignAngle:
      "Position the brand as the calm, opinionated alternative — software that makes the first 10 minutes feel effortless instead of overwhelming.",
    suggestedMessaging: [
      "Start in seconds, not setup sessions.",
      "Opinionated defaults so your team can stop configuring and start shipping.",
      "The workspace that gets out of your way.",
    ],
  },
  copy: {
    linkedin:
      "Most productivity tools sell you infinite flexibility. Then your team spends a week building the system instead of doing the work.\n\nWe took the opposite bet: opinionated defaults that get you running in minutes. No template marketplace. No setup committee. Just open it and go.\n\nThe teams shipping fastest aren't the ones with the most configurable tools — they're the ones who stopped configuring.",
    twitter:
      "Your team didn't sign up to build a productivity system. They signed up to ship.\n\nOpinionated defaults > infinite flexibility.\n\nStart in seconds, not setup sessions.",
    instagram:
      "Setup fatigue is real. ☕️\n\nWe built the workspace that gets out of your way — opinionated defaults, zero onboarding marathons, your team moving on day one.\n\nLess configuring. More shipping. ✨",
    email:
      "Subject: Stop building your productivity system\n\nHi {{first_name}},\n\nMost tools hand you a blank canvas and call it flexibility. Two weeks later you're still designing the system instead of using it.\n\nWe made a different choice: opinionated defaults that get your team productive in the first ten minutes. No template hunting, no setup sessions.\n\nWant to see what 'effortless' actually feels like?",
    cta: "Start free — you'll be set up before your coffee cools.",
    hashtags: [
      "#ProductivityTools",
      "#FutureOfWork",
      "#TeamWorkflow",
      "#SaaS",
      "#StartupTools",
    ],
  },
  imagePrompts: {
    heroImage: MOCK_HERO_PROMPT,
    instagramImage:
      "Flat-lay overhead shot of a tidy desk with a steaming coffee cup, a laptop showing a simple dashboard, a small plant, warm natural light, cozy and aspirational, soft shadows, square 1:1 composition with negative space for caption overlay.",
    productPhotography:
      "Studio product shot of a sleek app interface floating on a clean gradient background, sage-to-cream gradient, subtle soft reflection, crisp UI detail, premium SaaS aesthetic, centered composition, high key lighting.",
  },
  qa: {
    toneConsistency:
      "Strong. Every channel holds the calm, confident, slightly contrarian voice. Instagram is appropriately lighter without breaking character.",
    grammar:
      "Clean across all assets. No errors found. Email merge tag {{first_name}} is correctly placed.",
    brandAlignment:
      "Excellent alignment with the 'effortless, opinionated' angle. The 'stop configuring, start shipping' thread runs consistently through every asset.",
    missingInfo: [
      "No concrete proof point (metric, customer logo, or testimonial) to back the 'fastest teams' claim.",
      "CTA lacks a destination URL or offer specifics (trial length).",
    ],
    score: 9,
    summary:
      "A cohesive, on-brand campaign with a sharp, differentiated angle. Add one proof point and a concrete CTA offer to move from great to conversion-ready.",
  },
  heroImageUrl: buildHeroImageUrl(MOCK_HERO_PROMPT),
};
