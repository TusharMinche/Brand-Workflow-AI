"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Workflow,
  Sparkles,
  AlertTriangle,
  RotateCcw,
  BatteryWarning,
} from "lucide-react";
import { CampaignForm } from "@/components/CampaignForm";
import { WorkflowTimeline } from "@/components/WorkflowTimeline";
import { ResultsGrid, ResultsSkeleton } from "@/components/ResultsGrid";
import { Button } from "@/components/ui/button";
import { useCampaign } from "@/lib/use-campaign";
import { AGENT_STEPS } from "@/lib/types";

export default function Home() {
  const {
    status,
    agents,
    result,
    mode,
    error,
    rateLimited,
    retryAfter,
    generate,
    reset,
  } = useCampaign();
  const isRunning = status === "running";
  const showTimeline = status !== "idle";

  return (
    <div className="relative min-h-screen">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute top-1/3 right-0 h-96 w-96 rounded-full bg-sky-600/10 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 py-10 md:px-8">
        {/* Header */}
        <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20">
              <Workflow className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                BrandFlow <span className="text-primary">AI</span>
              </h1>
              <p className="text-sm text-muted-foreground">
                Your AI Marketing Squad
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border/60 bg-card/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            {AGENT_STEPS.length} agents · orchestrated workflow
          </span>
        </header>

        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* Left: form + timeline */}
          <div className="space-y-6">
            <CampaignForm onGenerate={generate} isRunning={isRunning} />

            <AnimatePresence>
              {showTimeline && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-semibold text-muted-foreground">
                      Workflow Timeline
                    </h2>
                    {mode && status === "done" && (
                      <span className="rounded-full bg-secondary/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        {mode === "n8n" ? "n8n workflow" : "direct mode"}
                      </span>
                    )}
                  </div>
                  <WorkflowTimeline agents={agents} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: results. Plain conditional render — each branch animates
              itself on mount, so we avoid AnimatePresence mode="wait" exit
              deadlocks while keeping smooth entrance transitions. */}
          <div>
            {status === "idle" && <EmptyState />}
            {status === "running" && <ResultsSkeleton />}
            {status === "error" &&
              (rateLimited ? (
                <RateLimitState retryAfter={retryAfter} onRetry={reset} />
              ) : (
                <ErrorState message={error} onRetry={reset} />
              ))}
            {status === "done" && result && <ResultsGrid result={result} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-card/30 p-10 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
        <Sparkles className="h-6 w-6 text-primary" />
      </div>
      <h3 className="text-lg font-semibold">Your campaign appears here</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Fill in the brief and the squad — Research, Copywriting, Image Prompts,
        and QA — will collaborate to produce a complete, on-brand campaign.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {AGENT_STEPS.map((s) => (
          <span
            key={s.id}
            className="rounded-full border border-border/60 bg-secondary/40 px-3 py-1 text-xs text-muted-foreground"
          >
            {s.name}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/5 p-10 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 ring-1 ring-red-500/20">
        <AlertTriangle className="h-6 w-6 text-red-400" />
      </div>
      <h3 className="text-lg font-semibold">Generation failed</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {message ?? "Something went wrong while running the squad."}
      </p>
      <Button variant="outline" className="mt-6" onClick={onRetry}>
        <RotateCcw className="h-4 w-4" />
        Try again
      </Button>
    </motion.div>
  );
}

/** Format an ISO timestamp as "Sat, 28 Jun · 5:30 AM IST" for Indian users. */
function formatIST(iso: string): string {
  try {
    const d = new Date(iso);
    const parts = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    return `${get("weekday")}, ${get("day")} ${get("month")} · ${get("hour")}:${get("minute")} ${get("dayPeriod")} IST`;
  } catch {
    return "soon";
  }
}

/**
 * Friendly rate-limit state. Personality-first: free tier ran out, here's
 * exactly when it comes back. Recruiter-flavored, easy to copy-quote.
 */
function RateLimitState({
  retryAfter,
  onRetry,
}: {
  retryAfter: string | null;
  onRetry: () => void;
}) {
  const when = retryAfter ? formatIST(retryAfter) : null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/5 p-10 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 ring-1 ring-amber-500/20">
        <BatteryWarning className="h-6 w-6 text-amber-400" />
      </div>
      <h3 className="text-lg font-semibold">The squad is recharging ⚡</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        I&apos;m not Iron Man — no arc reactor of unlimited tokens here. The
        free tier hit its daily cap.
      </p>
      {when && (
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-sm">
          <span className="text-muted-foreground">Back online at</span>
          <span className="font-semibold text-amber-300">{when}</span>
        </div>
      )}
      <p className="mt-5 max-w-md text-xs text-muted-foreground/80">
        Tip: switch <code className="rounded bg-secondary/60 px-1 py-0.5">AI_PROVIDER</code>{" "}
        to another configured provider in <code className="rounded bg-secondary/60 px-1 py-0.5">.env.local</code>{" "}
        to keep going without waiting.
      </p>
      <Button variant="outline" className="mt-6" onClick={onRetry}>
        <RotateCcw className="h-4 w-4" />
        Dismiss
      </Button>
    </motion.div>
  );
}
