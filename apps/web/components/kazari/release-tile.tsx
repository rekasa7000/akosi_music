"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { SWEEPS } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";
import { Crest } from "./crest";
import { ObiBand } from "./obi-band";
import { catalogCode, suiteFor } from "./suite";

// A release as the record itself: square cover art with its obi laid
// across the lower third — title, catalog code, artist and track count,
// read left to right. No cover (or a presigned URL that 404s) falls back
// to the artist's foil sweep, so a cover-less release still reads as
// part of that artist's set. Compact: the tile is the art, nothing else.
export function ReleaseTile({
  release,
  href,
  tilt = 0,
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
  tilt?: number;
  // Inside one artist's own pages the band prints the code, not the name.
  showArtist?: boolean;
  // A control pinned to the tile's corner (e.g. the lifecycle menu).
  overlay?: ReactNode;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const suite = suiteFor(release.artistId);
  const tracks = `${release.trackCount} track${release.trackCount === 1 ? "" : "s"}`;
  const hasCover = Boolean(release.coverUrl) && !broken;

  return (
    <div className={cn("relative min-w-0", className)}>
      <Link
        href={href}
        aria-label={`${release.title}, ${release.artistName}, ${tracks}`}
        className={cn(
          "group relative block transition-transform duration-300 hover:-translate-y-1",
          release.deletedAt && "opacity-55 saturate-50",
        )}
        style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
      >
        <div
          className="@container relative aspect-square overflow-hidden rounded-xl shadow-[5px_5px_0_0_var(--akosi-plum-shadow)]"
          style={hasCover ? undefined : { background: SWEEPS[suite.sweep] }}
        >
          {hasCover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={release.coverUrl!}
              alt=""
              className="size-full object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <div aria-hidden="true" className="akosi-foil-grain pointer-events-none absolute inset-0" />
          )}
          <div aria-hidden="true" className="akosi-foil-shine pointer-events-none absolute inset-0" />
          <ObiBand
            title={release.title}
            code={catalogCode(release.id)}
            status={showArtist ? release.artistName : tracks}
            tone={suite.tone}
            size="sm"
            lead={
              <Crest
                name={release.artistName}
                artistId={release.artistId}
                size={22}
                label={false}
                tone={suite.tone === "fg" ? "accent" : "fg"}
              />
            }
            className="bottom-[10%]"
          />
        </div>
      </Link>
      {overlay ? <div className="absolute top-1.5 left-1.5 z-20">{overlay}</div> : null}
    </div>
  );
}
