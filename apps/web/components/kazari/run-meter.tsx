export type RunTotals = { count: number; claimedCount: number; revokedCount: number };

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
