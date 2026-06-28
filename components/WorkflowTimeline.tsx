"use client";

import { motion } from "framer-motion";
import { Check, Loader2, X, ChevronDown } from "lucide-react";
import { Fragment } from "react";
import { AGENT_STEPS, type AgentId, type AgentStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<AgentStatus, string> = {
  pending: "Queued",
  running: "Working…",
  completed: "Completed",
  error: "Failed",
};

function StatusIcon({ status }: { status: AgentStatus }) {
  if (status === "completed")
    return <Check className="h-4 w-4 text-emerald-400" />;
  if (status === "running")
    return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
  if (status === "error") return <X className="h-4 w-4 text-red-400" />;
  return <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />;
}

export function WorkflowTimeline({
  agents,
}: {
  agents: Record<AgentId, AgentStatus>;
}) {
  return (
    <div className="space-y-1">
      {AGENT_STEPS.map((step, i) => {
        const status = agents[step.id];
        const active = status === "running";
        const done = status === "completed";
        const errored = status === "error";

        return (
          <Fragment key={step.id}>
            <motion.div
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors duration-300",
                active && "border-primary/50 bg-primary/5",
                done && "border-emerald-500/30 bg-emerald-500/5",
                errored && "border-red-500/40 bg-red-500/5",
                status === "pending" && "border-border/50 bg-card/40",
              )}
            >
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors",
                  active && "border-primary/50 bg-primary/10",
                  done && "border-emerald-500/40 bg-emerald-500/10",
                  errored && "border-red-500/40 bg-red-500/10",
                  status === "pending" && "border-border/60 bg-secondary/40",
                )}
              >
                <StatusIcon status={status} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-tight">{step.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {step.description}
                </p>
              </div>

              <span
                className={cn(
                  "shrink-0 text-xs font-medium",
                  active && "text-primary",
                  done && "text-emerald-400",
                  errored && "text-red-400",
                  status === "pending" && "text-muted-foreground/60",
                )}
              >
                {STATUS_LABEL[status]}
              </span>
            </motion.div>

            {i < AGENT_STEPS.length - 1 && (
              <div className="flex justify-center py-0.5">
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-colors",
                    done ? "text-emerald-500/50" : "text-border",
                  )}
                />
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
