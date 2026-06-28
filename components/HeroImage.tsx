"use client";

import { useState } from "react";
import { ImageOff, Sparkles, ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Hero image renderer for the campaign result.
 *
 * The browser fetches the Pollinations URL on first render — generation takes
 * ~5-10s. We show a shimmering skeleton during that time so the card never
 * looks empty, and degrade gracefully if generation fails (e.g. rate-limited).
 *
 * `next/image` would be ideal, but Pollinations URLs aren't in
 * `images.remotePatterns` — to keep config simple we use a raw <img>. The
 * `loading="eager"` hint nudges browsers to start the request immediately.
 */
export function HeroImage({
  url,
  prompt,
  className,
}: {
  url: string;
  prompt: string;
  className?: string;
}) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");

  return (
    <div
      className={cn(
        "group relative w-full overflow-hidden rounded-xl border border-border/60 bg-secondary/30",
        className,
      )}
      style={{ aspectRatio: "16 / 9" }}
    >
      {state !== "loaded" && state !== "error" && (
        <Skeleton className="absolute inset-0 h-full w-full" />
      )}

      {state === "error" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center p-6">
          <ImageOff className="h-6 w-6 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            Couldn&apos;t generate image — Pollinations may be rate-limited.
            Copy the prompt below and try a paid model.
          </p>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={prompt}
          loading="eager"
          decoding="async"
          onLoad={() => setState("loaded")}
          onError={() => setState("error")}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
            state === "loaded" ? "opacity-100" : "opacity-0",
          )}
        />
      )}

      {/* Provenance badge — recruiter-friendly transparency */}
      {state === "loaded" && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm opacity-0 transition-opacity group-hover:opacity-100"
        >
          <Sparkles className="h-2.5 w-2.5" />
          Pollinations · FLUX
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      )}
    </div>
  );
}

