"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { SWEEPS } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";
import { Crest } from "./crest";
import { suiteFor, type InkTone } from "./suite";

// Flat printed chips over the art, in the artist's ink: seal red with
// white, or paper with ink. Hard edges, no gradient — they're print.
const CHIP: Record<InkTone, string> = {
  accent: "bg-akosi-accent text-white",
  fg: "bg-akosi-surface text-akosi-fg",
};

// The shared record tile behind ReleaseTile and RunTile: the cover
// fills a square, the artist's crest sits top-left, an optional stamp
// sits top-right, and two flat chips print along the bottom edge — a
// label on the left and a big boxed numeral on the right. Caption and
// meta read underneath, off the art.
//
// No cover (or a presigned URL that 404s) gets a typographic cover: the
// artist's foil sweep with grain and a scrim, and the title set large in
// display type — a designed object in that artist's suite, not a blank.
export function RecordTile({
  title,
  coverUrl,
  artistId,
  artistName,
  label,
  numeral,
  stamp,
  caption,
  meta,
  footer,
  ariaLabel,
  href,
  onClick,
  dimmed = false,
  overlay,
  className,
}: {
  // Set large on the typographic cover when there's no art.
  title: string;
  coverUrl?: string | null;
  artistId: string;
  artistName: string;
  // Bottom-left chip (mono when it's a code).
  label: ReactNode;
  // Bottom-right boxed numeral.
  numeral: string;
  // Top-right mark (e.g. a Seal for owned cards).
  stamp?: ReactNode;
  caption: ReactNode;
  meta?: ReactNode;
  // Printed under the meta (e.g. an ownership bar).
  footer?: ReactNode;
  ariaLabel: string;
  href?: string;
  onClick?: () => void;
  dimmed?: boolean;
  // A control pinned over the tile's top-right (e.g. the lifecycle menu).
  overlay?: ReactNode;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const suite = suiteFor(artistId);
  const chip = CHIP[suite.tone];
  const hasCover = Boolean(coverUrl) && !broken;

  const body = (
    <>
      <div
        className="@container relative aspect-square overflow-hidden rounded-lg transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[5px_5px_0_0_var(--akosi-plum-shadow)]"
        style={hasCover ? undefined : { background: SWEEPS[suite.sweep] }}
      >
        {hasCover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl!} alt="" className="size-full object-cover" onError={() => setBroken(true)} />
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
              {title}
            </p>
          </>
        )}
        <div aria-hidden="true" className="akosi-foil-shine pointer-events-none absolute inset-0" />

        {/* The artist's mark, where a label puts its logo. */}
        <span className="absolute top-[6%] left-[6%]">
          <Crest name={artistName} artistId={artistId} size={24} label={false} />
        </span>
        {stamp ? <span className="absolute top-[6%] right-[6%]">{stamp}</span> : null}

        {/* Printed chips along the bottom edge. */}
        <span
          className={cn(
            "absolute bottom-[6%] left-[6%] max-w-[58%] truncate rounded-[3px] px-1.5 py-1 text-[10px] leading-none font-medium tracking-wider",
            chip,
          )}
        >
          {label}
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
        {caption}
      </p>
      {meta ? <p className="mt-0.5 line-clamp-2 text-xs text-akosi-muted-fg">{meta}</p> : null}
    </>
  );

  const shared = cn("group block w-full rounded-lg text-left", dimmed && "opacity-55 saturate-50");

  return (
    <div className={cn("relative min-w-0", className)}>
      {onClick ? (
        <button type="button" onClick={onClick} aria-label={ariaLabel} className={shared}>
          {body}
        </button>
      ) : href ? (
        <Link href={href} aria-label={ariaLabel} className={shared}>
          {body}
        </Link>
      ) : (
        <div role="group" aria-label={ariaLabel} className={shared}>
          {body}
        </div>
      )}
      {footer ? <div className="mt-1">{footer}</div> : null}
      {overlay ? <div className="absolute top-1.5 right-1.5 z-20">{overlay}</div> : null}
    </div>
  );
}
