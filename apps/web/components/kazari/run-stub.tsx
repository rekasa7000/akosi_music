import type { ReactNode } from "react";
import { SWEEPS } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";
import { Crest } from "./crest";
import type { RunTotals } from "./run-meter";
import { suiteFor } from "./suite";

// How many offset tickets pile behind a run: one card is a single
// stub, a typical ~100-card run shows a stack of three.
function stackDepth(count: number): number {
  if (count >= 50) return 3;
  if (count >= 10) return 2;
  if (count >= 2) return 1;
  return 0;
}

// A run — one track pressed under one edition label, ~100 cards — as a
// landscape ticket stub. Left: a sliver of the artist's foil, the crest,
// the track, edition and size, and the ownership bar along the bottom.
// Right, past the perforation: the stub, stamped in seal red with
// "claimed/total" once any card has an owner. The pile behind it is the
// run's size. Compact (~5.5rem tall) so dozens of runs still scan.
export function RunStub({
  run,
  flag,
  onClick,
  className,
}: {
  run: RunTotals & {
    trackTitle: string;
    artistId: string;
    artistName: string;
    editionLabel: string | null;
  };
  // An extra stamp pinned over the top edge (the teal "New").
  flag?: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const suite = suiteFor(run.artistId);
  const open = run.count - run.claimedCount - run.revokedCount;
  const allRevoked = run.revokedCount === run.count;
  const edition = run.editionLabel ?? "Standard edition";
  const pct = (n: number) => `${run.count > 0 ? (n / run.count) * 100 : 0}%`;
  const label = `${run.trackTitle}, ${edition}: ${run.count} cards, ${run.claimedCount} claimed, ${open} open${
    run.revokedCount ? `, ${run.revokedCount} revoked` : ""
  }`;

  const ticket = (
    <div className={cn("relative transition-transform duration-300", onClick && "group-hover:-translate-y-0.5")}>
      {Array.from({ length: stackDepth(run.count) }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="akosi-stub absolute inset-0 rounded-xl border-2 border-akosi-fg/15 bg-akosi-surface"
          style={{ transform: `translate(${(i + 1) * 4}px, ${(i + 1) * -5}px)` }}
        />
      ))}
      {/* Paper stacking: a hard plum copy, its notches punched wider so
          the shadow never shows through the stub's own. */}
      <div
        aria-hidden="true"
        className="akosi-stub absolute inset-0 translate-x-1 translate-y-1 rounded-xl bg-[var(--akosi-plum-shadow)] [--akosi-notch:0.9rem]"
      />
      <div
        className={cn(
          "akosi-stub relative flex h-[5.5rem] overflow-hidden rounded-xl border-2 border-akosi-fg/15 bg-akosi-surface",
          allRevoked && "opacity-60",
        )}
      >
        {/* The card's foil peeking out at the edge — the artist's sweep. */}
        <span aria-hidden="true" className="relative w-2.5 shrink-0" style={{ background: SWEEPS[suite.sweep] }}>
          <span className="akosi-foil-grain absolute inset-0" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col justify-between py-2.5 pr-3 pl-3">
          <div className="flex min-w-0 items-center gap-2">
            <Crest name={run.artistName} artistId={run.artistId} size={22} label={false} />
            <p className="min-w-0 truncate font-display text-base leading-tight font-bold tracking-tight lowercase">
              {run.trackTitle}
            </p>
          </div>
          <p className="truncate text-xs text-akosi-muted-fg tabular-nums">
            {edition} · ×{run.count}
          </p>
          <div aria-hidden="true" className="flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-akosi-fg/10">
            {run.claimedCount > 0 ? <div className="bg-akosi-accent" style={{ width: pct(run.claimedCount) }} /> : null}
            {open > 0 ? <div className="bg-akosi-accent-2/45" style={{ width: pct(open) }} /> : null}
            {run.revokedCount > 0 ? <div className="bg-akosi-fg/25" style={{ width: pct(run.revokedCount) }} /> : null}
          </div>
        </div>
        {/* The stub, torn along the perforation. */}
        <div
          className={cn(
            "flex w-[5.5rem] shrink-0 flex-col items-center justify-center border-l-2 border-dashed text-center font-display leading-none font-bold uppercase",
            run.claimedCount > 0
              ? "border-white/40 bg-akosi-accent text-white"
              : allRevoked
                ? "border-akosi-fg/20 text-akosi-muted-fg"
                : "border-akosi-fg/20 text-akosi-accent-2",
          )}
        >
          {run.claimedCount > 0 ? (
            <>
              <span className="text-lg tabular-nums">
                {run.claimedCount}
                <span className="text-xs opacity-80">/{run.count}</span>
              </span>
              <span className="mt-1 text-[10px] tracking-[0.16em]">claimed</span>
            </>
          ) : allRevoked ? (
            <span className="text-[10px] tracking-[0.16em]">revoked</span>
          ) : (
            <>
              <span className="text-lg tabular-nums">{open}</span>
              <span className="mt-1 text-[10px] tracking-[0.16em]">open</span>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className={cn("relative min-w-0 pt-4 pr-3", className)}>
      {flag ? <div className="absolute top-1 left-3 z-20">{flag}</div> : null}
      {onClick ? (
        <button type="button" onClick={onClick} aria-label={label} className="group block w-full text-left">
          {ticket}
        </button>
      ) : (
        <div role="group" aria-label={label}>
          {ticket}
        </div>
      )}
    </div>
  );
}
