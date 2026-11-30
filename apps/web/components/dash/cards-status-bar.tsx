import { cn } from "@/lib/utils";

export type CardsByStatus = { UNCLAIMED: number; CLAIMED: number; REVOKED: number };

// Every card by status as one flat ke bar (unclaimed / claimed / revoked)
// with its counts — shared by the admin overview and the artist home.
export function CardsStatusBar({ byStatus }: { byStatus: CardsByStatus }) {
  const total = byStatus.UNCLAIMED + byStatus.CLAIMED + byStatus.REVOKED;
  const segments = [
    { key: "UNCLAIMED", label: "Unclaimed", value: byStatus.UNCLAIMED, className: "bg-akosi-accent-2" },
    { key: "CLAIMED", label: "Claimed", value: byStatus.CLAIMED, className: "bg-akosi-accent" },
    { key: "REVOKED", label: "Revoked", value: byStatus.REVOKED, className: "bg-akosi-fg/25" },
  ] as const;

  return (
    <div className="rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface p-5">
      <p className="font-display text-base font-medium">Cards by status</p>
      {total === 0 ? (
        <p className="mt-3 text-sm text-akosi-muted-fg">No cards provisioned yet.</p>
      ) : (
        <>
          <div className="mt-4 flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-akosi-bg">
            {segments.map((s) =>
              s.value > 0 ? (
                <div key={s.key} className={s.className} style={{ width: `${(s.value / total) * 100}%` }} />
              ) : null,
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {segments.map((s) => (
              <div key={s.key} className="flex items-center gap-1.5 text-sm">
                <span className={cn("size-2.5 rounded-full", s.className)} />
                <span className="font-medium text-akosi-fg tabular-nums">{s.value}</span>
                <span className="text-akosi-muted-fg">{s.label}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
