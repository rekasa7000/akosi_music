import type { ReactNode } from "react";
import { StatusStamp } from "@/components/dash/status-stamp";
import { cn } from "@/lib/utils";
import { Crest } from "./crest";
import { Seal } from "./seal";
import { Slip } from "./slip";
import { catalogCode, suiteFor } from "./suite";

export type RunTotals = { count: number; claimedCount: number; revokedCount: number };

// How deep the pile behind a run's slip is: a single card is one slip,
// a typical ~100-card run is a full stack of three.
function stackDepth(count: number): number {
  if (count >= 50) return 3;
  if (count >= 10) return 2;
  if (count >= 2) return 1;
  return 0;
}

// Ownership across a run as one flat ink bar: claimed (seal red), still
// open (dashed-stamp orange, lighter), revoked (muted). Ke — no foil.
export function RunMeter({ count, claimedCount, revokedCount }: RunTotals) {
  const open = count - claimedCount - revokedCount;
  const pct = (n: number) => `${count > 0 ? (n / count) * 100 : 0}%`;
  return (
    <div className="mt-2">
      <div
        role="img"
        aria-label={`${claimedCount} claimed, ${open} open, ${revokedCount} revoked of ${count}`}
        className="flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-akosi-fg/10"
      >
        {claimedCount > 0 ? <div className="bg-akosi-accent" style={{ width: pct(claimedCount) }} /> : null}
        {open > 0 ? <div className="bg-akosi-accent-2/45" style={{ width: pct(open) }} /> : null}
        {revokedCount > 0 ? <div className="bg-akosi-fg/25" style={{ width: pct(revokedCount) }} /> : null}
      </div>
      <p className="mt-1.5 truncate text-xs text-akosi-muted-fg tabular-nums">
        {claimedCount} claimed · {open} open{revokedCount > 0 ? ` · ${revokedCount} revoked` : ""}
      </p>
    </div>
  );
}

// A run — every card pressed for one track under one edition label —
// printed as a single slip with the rest of the run piled behind it.
// The corner seal prints how much of the run has owners ("12/100").
export function RunSlip({
  run,
  code,
  tilt = 0,
  flag,
  onClick,
  href,
}: {
  run: RunTotals & {
    trackTitle: string;
    releaseId?: string;
    artistId: string;
    artistName: string;
    editionLabel: string | null;
  };
  // Overrides the band's code (default: the release's catalog code).
  code?: string;
  tilt?: number;
  // An extra stamp pinned to the head (the teal "New").
  flag?: ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const suite = suiteFor(run.artistId);
  const allRevoked = run.revokedCount === run.count;
  const edition = run.editionLabel ?? "Standard edition";

  return (
    <div className="relative min-w-0">
      {flag ? <div className="absolute -top-2 -left-1 z-20">{flag}</div> : null}
      <Slip
        title={run.trackTitle}
        code={code ?? (run.releaseId ? catalogCode(run.releaseId) : `×${run.count}`)}
        sweep={suite.sweep}
        tone={suite.tone}
        tilt={tilt}
        stack={stackDepth(run.count)}
        dimmed={allRevoked}
        onClick={onClick}
        href={href}
        ariaLabel={`${run.trackTitle}, ${edition}: ${run.count} cards, ${run.claimedCount} claimed`}
        head={<Crest name={run.artistName} artistId={run.artistId} size={30} label={false} />}
        corner={
          run.claimedCount > 0 ? (
            <Seal label={`${run.claimedCount}/${run.count}`} detail="claimed" size="md" />
          ) : (
            <StatusStamp tone={allRevoked ? "muted" : "accent-2"} className={cn("bg-akosi-surface tabular-nums")}>
              {allRevoked ? "revoked" : `${run.count} open`}
            </StatusStamp>
          )
        }
        caption={edition}
        meta={`${run.count} card${run.count === 1 ? "" : "s"}`}
      />
      <RunMeter count={run.count} claimedCount={run.claimedCount} revokedCount={run.revokedCount} />
    </div>
  );
}
