"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/utils";

export type Accent = "violet" | "sky" | "amber" | "emerald";

const ACCENT: Record<Accent, { text: string; ring: string; glow: string }> = {
  violet: {
    text: "text-violet-300",
    ring: "ring-violet-500/20",
    glow: "bg-violet-500/10",
  },
  sky: {
    text: "text-sky-300",
    ring: "ring-sky-500/20",
    glow: "bg-sky-500/10",
  },
  amber: {
    text: "text-amber-300",
    ring: "ring-amber-500/20",
    glow: "bg-amber-500/10",
  },
  emerald: {
    text: "text-emerald-300",
    ring: "ring-emerald-500/20",
    glow: "bg-emerald-500/10",
  },
};

export function ResultCard({
  title,
  icon: Icon,
  accent,
  copyValue,
  index = 0,
  children,
}: {
  title: string;
  icon: LucideIcon;
  accent: Accent;
  copyValue: string;
  index?: number;
  children: React.ReactNode;
}) {
  const a = ACCENT[accent];
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.35, ease: "easeOut" }}
    >
      <Card className="h-full border-border/60 bg-card/60 backdrop-blur">
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="flex items-center gap-2.5 text-base">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg ring-1",
                a.glow,
                a.ring,
              )}
            >
              <Icon className={cn("h-4 w-4", a.text)} />
            </span>
            {title}
          </CardTitle>
          <CopyButton value={copyValue} label="Copy all" />
        </CardHeader>
        <CardContent className="space-y-4">{children}</CardContent>
      </Card>
    </motion.div>
  );
}

/** A labelled block of generated text with its own copy button. */
export function Field({
  label,
  value,
  copyable = true,
  mono = false,
}: {
  label: string;
  value: string;
  copyable?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        {copyable && <CopyButton value={value} className="px-2 py-0.5" />}
      </div>
      <p
        className={cn(
          "whitespace-pre-wrap text-sm leading-relaxed text-foreground/90",
          mono && "font-mono text-xs",
        )}
      >
        {value}
      </p>
    </div>
  );
}

/** A bulleted list block (e.g. competitor analysis, missing info). */
export function ListField({
  label,
  items,
}: {
  label: string;
  items: string[];
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li
            key={i}
            className="flex gap-2 text-sm leading-relaxed text-foreground/90"
          >
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/50" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Skeleton placeholder shown while the squad is working. */
export function ResultCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.08 }}
    >
      <Card className="h-full border-border/60 bg-card/40">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-6 w-16 rounded-md" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-[92%]" />
          <Skeleton className="h-3 w-[78%]" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-[85%]" />
        </CardContent>
      </Card>
    </motion.div>
  );
}
