import type { ReactNode } from "react";
import Link from "next/link";
import { SWEEPS, type SweepName } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";
import { INK, type InkTone } from "./suite";

// Slip (senjafuda): the tall 3:1 printed exchange slip collectors
// trade. One card or release per slip: a foil sweep (it stands in for
// the card) or flat paper, ticket notches punched on both sides, a
// vertical obi band carrying the title and catalog code, the artist's
// crest at the head, and a corner reserved for the seal or stamp —
// stamped across the slip's edge, outside the notch mask, so it reads
// as pressed on top of the paper.
// The band runs 75% of the slip's height (225cqw for a 1:3 slip). The
// code and padding take ~100px of it; the title gets the rest, sized from
// its own length (Space Grotesk bold lowercase averages ~0.58em per
// glyph) so short labels always print whole and only long titles can
// reach the ellipsis floor.
function titleSize(title: string): string {
  const glyphs = Math.max(title.length, 5) * 0.58;
  return `clamp(0.7rem, min(19cqw, calc((225cqw - 100px) / ${glyphs.toFixed(2)})), 2rem)`;
}

export function Slip({
  title,
  code,
  sweep,
  tone = "accent",
  head,
  corner,
  caption,
  meta,
  href,
  onClick,
  ariaLabel,
  tilt = 0,
  stack = 0,
  dimmed = false,
  className,
}: {
  title: string;
  code: string;
  // A foil sweep, or omit for flat paper (ke-adjacent grids).
  sweep?: SweepName;
  tone?: InkTone;
  // The mark at the slip's head — normally the artist Crest.
  head?: ReactNode;
  // The seal corner: a <Seal> when owned, a StatusStamp otherwise.
  corner?: ReactNode;
  // Printed under the slip like a collection label.
  caption?: ReactNode;
  meta?: ReactNode;
  href?: string;
  // Renders the slip as a button (e.g. "open this run in the ledger").
  onClick?: () => void;
  ariaLabel?: string;
  tilt?: number;
  // Extra slips fanned behind this one (0–3): a run of many cards reads
  // as a pile, deeper for bigger runs, instead of one tile per card.
  stack?: number;
  // Revoked/archived slips sit back.
  dimmed?: boolean;
  className?: string;
}) {
  const ink = INK[tone];

  const body = (
    <>
      <div
        className="relative transition-transform duration-300 group-hover:-translate-y-1"
        style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
      >
        {Array.from({ length: Math.min(stack, 3) }, (_, i) => (
          <div
            key={i}
            aria-hidden="true"
            className={cn(
              "akosi-ticket absolute inset-0 rounded-xl border-2 border-akosi-fg/15",
              sweep ? "brightness-75" : "bg-akosi-surface",
              dimmed && "opacity-55 saturate-50",
            )}
            style={{
              background: sweep ? SWEEPS[sweep] : undefined,
              transform: `translate(${(i + 1) * 5}px, ${(i + 1) * -4}px) rotate(${(i + 1) * 2.5}deg)`,
              zIndex: 0,
            }}
          />
        ))}
        {/* Paper stacking: a hard plum copy of the slip lifted behind it. */}
        <div
          aria-hidden="true"
          className="akosi-ticket absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-xl bg-[var(--akosi-plum-shadow)] [--akosi-notch:1.2rem]"
        />
        <div
          className={cn(
            "@container akosi-ticket relative aspect-[1/3] overflow-hidden rounded-xl",
            !sweep && "border-2 border-akosi-fg/15 bg-akosi-surface",
            dimmed && "opacity-55 saturate-50",
          )}
          style={sweep ? { background: SWEEPS[sweep] } : undefined}
        >
          {sweep ? (
            <>
              <div aria-hidden="true" className="akosi-foil-grain pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="akosi-foil-shine pointer-events-none absolute inset-0" />
            </>
          ) : null}
          {head ? (
            <div className="absolute inset-x-0 top-[5%] flex justify-center">{head}</div>
          ) : null}
          {/* The vertical obi: flat ink, printed rules on both long edges. */}
          <div
            className={cn(
              "absolute top-[18%] bottom-[7%] left-1/2 flex w-[46%] -translate-x-1/2 flex-col items-center gap-2 border-x-2 py-3",
              ink.fill,
              ink.text,
              ink.rule,
            )}
          >
            <span
              className="min-h-0 flex-1 overflow-hidden font-display leading-none font-bold tracking-tight text-ellipsis whitespace-nowrap lowercase [writing-mode:vertical-rl]"
              style={{ fontSize: titleSize(title) }}
            >
              {title}
            </span>
            <span
              className={cn(
                "shrink-0 border-t border-dashed pt-2 font-mono text-[9px] leading-none tracking-wider [writing-mode:vertical-rl] @max-[6.5rem]:hidden",
                ink.rule,
              )}
            >
              {code}
            </span>
          </div>
        </div>
        {corner ? <div className="absolute -right-2 -bottom-2 z-10">{corner}</div> : null}
      </div>
      {caption || meta ? (
        <div className="mt-4 min-w-0 px-0.5">
          {caption ? <div className="truncate text-sm font-medium text-akosi-fg">{caption}</div> : null}
          {meta ? <div className="mt-0.5 truncate text-xs text-akosi-muted-fg">{meta}</div> : null}
        </div>
      ) : null}
    </>
  );

  const shared = cn("group block min-w-0", className);

  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-label={ariaLabel} className={cn(shared, "w-full text-left")}>
        {body}
      </button>
    );
  }

  return href ? (
    <Link href={href} aria-label={ariaLabel} className={shared}>
      {body}
    </Link>
  ) : (
    <div aria-label={ariaLabel} role={ariaLabel ? "group" : undefined} className={shared}>
      {body}
    </div>
  );
}
