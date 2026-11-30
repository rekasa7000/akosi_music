"use client";

import { useState, type ReactNode } from "react";
import { SWEEPS, type SweepName } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";

// The physical akosi music card, as it actually exists: a portrait card
// (54 × 86 mm) with rounded corners. The front is full-bleed artwork
// commissioned per release; the back is white with the black akosi
// music wordmark. Like a printed object, its colors don't follow the
// room's light/dark theme. Children are printed on top (an ObiBand, a
// Seal over the edge) and may overhang it — only the art is clipped.
export function CardObject({
  side = "front",
  art,
  sweep = "ember",
  rotate = 0,
  stacked = true,
  className,
  children,
}: {
  side?: "front" | "back";
  // Front artwork. Missing or failing art falls back to the foil sweep.
  art?: string | null;
  sweep?: SweepName;
  rotate?: number;
  // Hard plum offset, the paper-stack depth; off inside other paper.
  stacked?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const [broken, setBroken] = useState(false);
  const showArt = side === "front" && Boolean(art) && !broken;

  return (
    <div
      className={cn("@container relative aspect-[54/86] w-full", className)}
      style={rotate ? { transform: `rotate(${rotate}deg)` } : undefined}
    >
      <div
        className={cn(
          "absolute inset-0 overflow-hidden rounded-[7cqw] ring-1 ring-black/10",
          stacked && "shadow-[6px_6px_0_0_var(--akosi-plum-shadow)]",
          side === "back" ? "bg-white" : undefined,
        )}
        style={side === "front" && !showArt ? { background: SWEEPS[sweep] } : undefined}
      >
        {side === "back" ? (
          // The printed back: the wordmark, centered, black on white —
          // fixed regardless of theme, like the real card.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/logo-black.png"
            alt=""
            className="absolute top-1/2 left-1/2 w-[64%] -translate-x-1/2 -translate-y-1/2"
          />
        ) : showArt ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={art!} alt="" className="size-full object-cover" onError={() => setBroken(true)} />
        ) : (
          <div aria-hidden="true" className="akosi-foil-grain absolute inset-0" />
        )}
        {/* The laminate: a soft sheen from the top-left, and the shine
            band that sweeps across on hover/focus. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/25 via-transparent to-black/10"
        />
        <div aria-hidden="true" className="akosi-foil-shine pointer-events-none absolute inset-0" />
      </div>
      {children}
    </div>
  );
}
