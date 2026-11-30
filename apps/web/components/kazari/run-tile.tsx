import type { ReactNode } from "react";
import { RecordTile } from "./record-tile";
import { RunMeter, type RunTotals } from "./run-meter";
import { Seal } from "./seal";

// A run — one track pressed under one edition label, typically ~100
// cards — as its record: the release's cover (or a typographic cover of
// the track), the edition printed bottom-left, the run size as the boxed
// numeral, and the owners' seal stamped top-right once any card in the
// run has one. The ownership bar reads underneath.
export function RunTile({
  run,
  flag,
  onClick,
  className,
}: {
  run: RunTotals & {
    trackTitle: string;
    releaseTitle?: string;
    artistId: string;
    artistName: string;
    editionLabel: string | null;
    coverUrl?: string | null;
  };
  // An extra stamp pinned over the tile (the teal "New").
  flag?: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const edition = run.editionLabel ?? "Standard edition";
  const allRevoked = run.revokedCount === run.count;

  return (
    <div className={className}>
      <RecordTile
        title={run.trackTitle}
        coverUrl={run.coverUrl}
        artistId={run.artistId}
        artistName={run.artistName}
        label={<span className="font-display font-bold uppercase">{run.editionLabel ?? "Standard"}</span>}
        numeral={`×${run.count}`}
        stamp={
          run.claimedCount > 0 ? (
            <Seal label={`${run.claimedCount} claimed`} />
          ) : (
            flag ?? null
          )
        }
        caption={run.trackTitle}
        meta={run.releaseTitle ? `${run.releaseTitle} · ${edition}` : edition}
        footer={<RunMeter count={run.count} claimedCount={run.claimedCount} revokedCount={run.revokedCount} />}
        ariaLabel={`${run.trackTitle}, ${edition}: ${run.count} cards, ${run.claimedCount} claimed`}
        onClick={onClick}
        dimmed={allRevoked}
      />
    </div>
  );
}
