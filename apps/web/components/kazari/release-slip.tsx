import { StatusStamp } from "@/components/dash/status-stamp";
import { Crest } from "./crest";
import { Slip } from "./slip";
import { catalogCode, suiteFor } from "./suite";

// A release printed as a slip in its artist's Suite: their sweep and
// band ink, their crest at the head, the catalog code on the band, and
// the track count stamped in the corner. Used wherever releases are
// shown as a collection (overview strip, an artist's suite).
export function ReleaseSlip({
  release,
  href,
  tilt = 0,
  showArtist = true,
  className,
}: {
  release: {
    id: string;
    title: string;
    artistId: string;
    artistName: string;
    trackCount: number;
    deletedAt?: string | null;
  };
  href?: string;
  tilt?: number;
  // Inside one artist's own page the name under each slip is noise.
  showArtist?: boolean;
  className?: string;
}) {
  const suite = suiteFor(release.artistId);
  const tracks = `${release.trackCount} track${release.trackCount === 1 ? "" : "s"}`;

  return (
    <Slip
      title={release.title}
      code={catalogCode(release.id)}
      sweep={suite.sweep}
      tone={suite.tone}
      tilt={tilt}
      dimmed={Boolean(release.deletedAt)}
      href={href}
      ariaLabel={`${release.title}, ${release.artistName}, ${tracks}`}
      head={<Crest name={release.artistName} artistId={release.artistId} size={30} label={false} />}
      corner={
        <StatusStamp tone="muted" className="bg-akosi-surface tabular-nums" rotate>
          {tracks}
        </StatusStamp>
      }
      caption={release.title}
      meta={
        showArtist ? (
          release.artistName
        ) : (
          <span className="font-mono tracking-wider">{catalogCode(release.id)}</span>
        )
      }
      className={className}
    />
  );
}
