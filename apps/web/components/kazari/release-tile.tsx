import type { ReactNode } from "react";
import { RecordTile } from "./record-tile";
import { catalogCode } from "./suite";

// A release as its record: cover (or typographic cover), the artist's
// crest, the catalog code and a boxed track-count numeral printed along
// the bottom edge; title and artist underneath.
export function ReleaseTile({
  release,
  href,
  showArtist = true,
  overlay,
  className,
}: {
  release: {
    id: string;
    title: string;
    artistId: string;
    artistName: string;
    trackCount: number;
    coverUrl?: string | null;
    deletedAt?: string | null;
  };
  href: string;
  // Inside one artist's own pages the meta prints the code instead.
  showArtist?: boolean;
  overlay?: ReactNode;
  className?: string;
}) {
  const tracks = `${release.trackCount} track${release.trackCount === 1 ? "" : "s"}`;
  const code = catalogCode(release.id);

  return (
    <RecordTile
      title={release.title}
      coverUrl={release.coverUrl}
      artistId={release.artistId}
      artistName={release.artistName}
      label={<span className="font-mono">{code}</span>}
      numeral={String(release.trackCount).padStart(2, "0")}
      caption={release.title}
      meta={
        showArtist ? (
          `${release.artistName} · ${tracks}`
        ) : (
          <>
            <span className="font-mono tracking-wider">{code}</span> · {tracks}
          </>
        )
      }
      ariaLabel={`${release.title}, ${release.artistName}, ${tracks}`}
      href={href}
      dimmed={Boolean(release.deletedAt)}
      overlay={overlay}
      className={className}
    />
  );
}
