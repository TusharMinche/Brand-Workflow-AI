"use client";

import { Search, PenLine, ImageIcon, ShieldCheck } from "lucide-react";
import {
  ResultCard,
  ResultCardSkeleton,
  Field,
  ListField,
} from "@/components/ResultCard";
import { HeroImage } from "@/components/HeroImage";
import { cn } from "@/lib/utils";
import type { CampaignResult } from "@/lib/types";

function scoreColor(score: number) {
  if (score >= 8) return "text-emerald-400 ring-emerald-500/30 bg-emerald-500/10";
  if (score >= 5) return "text-amber-400 ring-amber-500/30 bg-amber-500/10";
  return "text-red-400 ring-red-500/30 bg-red-500/10";
}

export function ResultsSkeleton() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <ResultCardSkeleton key={i} index={i} />
      ))}
    </div>
  );
}

export function ResultsGrid({ result }: { result: CampaignResult }) {
  const { research, copy, imagePrompts, qa, heroImageUrl } = result;

  const researchCopy = [
    "COMPETITOR ANALYSIS",
    ...research.competitorAnalysis.map((c) => `• ${c}`),
    "",
    `CAMPAIGN ANGLE\n${research.campaignAngle}`,
    "",
    "SUGGESTED MESSAGING",
    ...research.suggestedMessaging.map((m) => `• ${m}`),
  ].join("\n");

  const copyAll = [
    `LINKEDIN\n${copy.linkedin}`,
    `TWITTER\n${copy.twitter}`,
    `INSTAGRAM\n${copy.instagram}`,
    `EMAIL\n${copy.email}`,
    `CTA\n${copy.cta}`,
    `HASHTAGS\n${copy.hashtags.join(" ")}`,
  ].join("\n\n");

  const imageCopy = [
    `HERO IMAGE\n${imagePrompts.heroImage}`,
    `INSTAGRAM\n${imagePrompts.instagramImage}`,
    `PRODUCT PHOTOGRAPHY\n${imagePrompts.productPhotography}`,
  ].join("\n\n");

  const qaCopy = [
    `SCORE: ${qa.score}/10`,
    `\nSUMMARY\n${qa.summary}`,
    `\nTONE CONSISTENCY\n${qa.toneConsistency}`,
    `\nGRAMMAR\n${qa.grammar}`,
    `\nBRAND ALIGNMENT\n${qa.brandAlignment}`,
    qa.missingInfo.length
      ? `\nMISSING INFO\n${qa.missingInfo.map((m) => `• ${m}`).join("\n")}`
      : "",
  ].join("\n");

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <ResultCard
        title="Research"
        icon={Search}
        accent="violet"
        copyValue={researchCopy}
        index={0}
      >
        <ListField
          label="Competitor Analysis"
          items={research.competitorAnalysis}
        />
        <Field label="Campaign Angle" value={research.campaignAngle} />
        <ListField
          label="Suggested Messaging"
          items={research.suggestedMessaging}
        />
      </ResultCard>

      <ResultCard
        title="Copy"
        icon={PenLine}
        accent="sky"
        copyValue={copyAll}
        index={1}
      >
        <Field label="LinkedIn" value={copy.linkedin} />
        <Field label="Twitter / X" value={copy.twitter} />
        <Field label="Instagram" value={copy.instagram} />
        <Field label="Email" value={copy.email} />
        <Field label="CTA" value={copy.cta} />
        <div className="space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Hashtags
          </span>
          <div className="flex flex-wrap gap-1.5">
            {copy.hashtags.map((h) => (
              <span
                key={h}
                className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300 ring-1 ring-sky-500/20"
              >
                {h}
              </span>
            ))}
          </div>
        </div>
      </ResultCard>

      <ResultCard
        title="Image Prompts"
        icon={ImageIcon}
        accent="amber"
        copyValue={imageCopy}
        index={2}
      >
        {heroImageUrl && (
          <HeroImage url={heroImageUrl} prompt={imagePrompts.heroImage} />
        )}
        <Field label="Hero Image" value={imagePrompts.heroImage} mono />
        <Field label="Instagram" value={imagePrompts.instagramImage} mono />
        <Field
          label="Product Photography"
          value={imagePrompts.productPhotography}
          mono
        />
      </ResultCard>

      <ResultCard
        title="QA Review"
        icon={ShieldCheck}
        accent="emerald"
        copyValue={qaCopy}
        index={3}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold ring-1",
              scoreColor(qa.score),
            )}
          >
            {qa.score}
          </span>
          <p className="text-sm leading-relaxed text-foreground/90">
            {qa.summary}
          </p>
        </div>
        <Field label="Tone Consistency" value={qa.toneConsistency} copyable={false} />
        <Field label="Grammar" value={qa.grammar} copyable={false} />
        <Field label="Brand Alignment" value={qa.brandAlignment} copyable={false} />
        {qa.missingInfo.length > 0 && (
          <ListField label="Missing Info" items={qa.missingInfo} />
        )}
      </ResultCard>
    </div>
  );
}
