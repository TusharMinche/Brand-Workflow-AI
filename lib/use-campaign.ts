"use client";

import { useCallback, useRef, useState } from "react";
import {
  AGENT_STEPS,
  type AgentId,
  type AgentStatus,
  type CampaignInput,
  type CampaignResult,
  type OrchestrationMode,
} from "./types";
import { fetchCampaign } from "./api";

export type RunStatus = "idle" | "running" | "done" | "error";

type AgentStatusMap = Record<AgentId, AgentStatus>;

const ALL_PENDING: AgentStatusMap = {
  research: "pending",
  copy: "pending",
  image: "pending",
  qa: "pending",
};

/** Minimum time each non-final step is shown as "running" before completing. */
const STEP_PACE_MS = 900;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Drives the campaign generation + the *optimistic* workflow timeline.
 *
 * We can't get true per-agent progress from a single webhook response, so the
 * timeline advances on a fixed cadence while the request is in flight. The
 * final step (QA) only completes once the real response resolves — so the
 * animation always finishes in sync with the data, never before it.
 */
export function useCampaign() {
  const [status, setStatus] = useState<RunStatus>("idle");
  const [agents, setAgents] = useState<AgentStatusMap>(ALL_PENDING);
  const [result, setResult] = useState<CampaignResult | null>(null);
  const [mode, setMode] = useState<OrchestrationMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [retryAfter, setRetryAfter] = useState<string | null>(null);
  const runId = useRef(0);

  const setAgent = useCallback((id: AgentId, s: AgentStatus) => {
    setAgents((prev) => ({ ...prev, [id]: s }));
  }, []);

  const generate = useCallback(
    async (input: CampaignInput) => {
      const myRun = ++runId.current;
      setStatus("running");
      setError(null);
      setResult(null);
      setMode(null);
      setRateLimited(false);
      setRetryAfter(null);
      setAgents(ALL_PENDING);

      // Kick off the real request immediately; animate while it resolves.
      const dataPromise = fetchCampaign(input);

      try {
        for (let i = 0; i < AGENT_STEPS.length; i++) {
          if (runId.current !== myRun) return; // a newer run superseded this one
          const id = AGENT_STEPS[i].id;
          setAgent(id, "running");

          const isLast = i === AGENT_STEPS.length - 1;
          if (!isLast) {
            await sleep(STEP_PACE_MS);
            if (runId.current !== myRun) return;
            setAgent(id, "completed");
          } else {
            // Final step waits for the actual response.
            const res = await dataPromise;
            if (runId.current !== myRun) return;
            if (!res.ok || !res.result) {
              // Preserve structured rate-limit info on the error path so the
              // UI can render the dedicated "out of tokens" state.
              if (res.rateLimited) setRateLimited(true);
              if (res.retryAfter) setRetryAfter(res.retryAfter);
              throw new Error(res.error ?? "Generation failed");
            }
            setAgent(id, "completed");
            setResult(res.result);
            setMode(res.mode);
            setStatus("done");
          }
        }
      } catch (err) {
        if (runId.current !== myRun) return;
        setAgents((prev) => {
          // Mark the in-flight (running) agent as errored.
          const next = { ...prev };
          for (const step of AGENT_STEPS) {
            if (next[step.id] === "running") next[step.id] = "error";
          }
          return next;
        });
        setError(err instanceof Error ? err.message : "Something went wrong");
        setStatus("error");
      }
    },
    [setAgent],
  );

  const reset = useCallback(() => {
    runId.current++;
    setStatus("idle");
    setAgents(ALL_PENDING);
    setResult(null);
    setMode(null);
    setError(null);
    setRateLimited(false);
    setRetryAfter(null);
  }, []);

  return {
    status,
    agents,
    result,
    mode,
    error,
    rateLimited,
    retryAfter,
    generate,
    reset,
  };
}
