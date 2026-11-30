"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { SWEEPS } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";
import { Crest } from "./crest";
import { catalogCode, suiteFor, type InkTone } from "./suite";

// Flat printed chips over the art, in the artist's ink: seal red with
// white, or paper with ink. Hard edges, no gradient — they're print.
const CHIP: Record<InkTone, string> = {
  accent: "bg-akosi-accent text-white",
  fg: "bg-akosi-surface text-akosi-fg",
};

// A release as its record: the cover fills the square, the artist's
// crest sits in the corner, and two flat chips are printed along the
// bottom edge — the catalog code, and the track count as a big boxed
// numeral. Title and artist read underneath, off the art.
//
// No cover (or a presigned URL that 404s) gets a typographic cover:
// the artist's foil sweep with grain, and the title set large in
// display type over the sweep's dark end — so a cover-less release is
// still a designed object in that artist's suite, never a blank tile.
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
  // Inside one artist's own pages the caption prints the code instead.
  showArtist?: boolean;
  // A control pinned to the tile's top-right (e.g. the lifecycle menu).
  overlay?: ReactNode;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const suite = suiteFor(release.artistId);
  const chip = CHIP[suite.tone];
  const tracks = `${release.trackCount} track${release.trackCount === 1 ? "" : "s"}`;
  const hasCover = Boolean(release.coverUrl) && !broken;
  const numeral = String(release.trackCount).padStart(2, "0");

  return (
    <div className={cn("relative min-w-0", className)}>
      <Link
        href={href}
        aria-label={`${release.title}, ${release.artistName}, ${tracks}`}
        className={cn("group block rounded-lg", release.deletedAt && "opacity-55 saturate-50")}
      >
        <div
          className="@container relative aspect-square overflow-hidden rounded-lg transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[5px_5px_0_0_var(--akosi-plum-shadow)]"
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
            <>
              <div aria-hidden="true" className="akosi-foil-grain pointer-events-none absolute inset-0" />
              {/* Scrim pins the sweep's dark end under the type. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-linear-to-br from-black/45 via-black/10 to-transparent"
              />
              <p
                aria-hidden="true"
                className="absolute top-[30%] right-[8%] left-[8%] line-clamp-3 font-display leading-[0.9] font-bold tracking-tight break-words text-white lowercase"
                style={{ fontSize: "clamp(1rem, 14cqw, 2.75rem)" }}
              >
                {release.title}
              </p>
            </>
          )}
          <div aria-hidden="true" className="akosi-foil-shine pointer-events-none absolute inset-0" />

          {/* The artist's mark, where a label puts its logo. */}
          <span className="absolute top-[6%] left-[6%]">
            <Crest name={release.artistName} artistId={release.artistId} size={24} label={false} />
          </span>

          {/* Printed chips along the bottom edge. */}
          <span
            className={cn(
              "absolute bottom-[6%] left-[6%] max-w-[58%] truncate rounded-[3px] px-1.5 py-1 font-mono text-[10px] leading-none font-medium tracking-wider",
              chip,
            )}
          >
            {catalogCode(release.id)}
          </span>
          <span
            className={cn(
              "absolute right-[6%] bottom-[6%] rounded-[3px] border-2 border-current px-1 font-display leading-none font-bold tabular-nums",
              chip,
            )}
            style={{ fontSize: "clamp(1.1rem, 13cqw, 2.25rem)" }}
          >
            {numeral}
          </span>
        </div>

        <p className="mt-2.5 truncate font-display text-sm font-semibold text-akosi-fg group-hover:text-akosi-accent-2">
          {release.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-akosi-muted-fg">
          {showArtist ? `${release.artistName} · ${tracks}` : (
            <>
              <span className="font-mono tracking-wider">{catalogCode(release.id)}</span> · {tracks}
            </>
          )}
        </p>
      </Link>
      {overlay ? <div className="absolute top-1.5 right-1.5 z-20">{overlay}</div> : null}
    </div>
  );
}
