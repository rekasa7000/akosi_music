import { cn } from "@/lib/utils";
import { INK, monogram, suiteFor, type InkTone } from "./suite";

// Crest (mon): the artist's compact circular mark. A flat ink disc,
// an inner hairline ring like a printed mon's border, and the
// monogram in display type. Built to hold at 16px (ring drops, one
// letter) up to a card-corner or page-header size.
export function Crest({
  name,
  artistId,
  size = 32,
  tone,
  className,
  label = true,
}: {
  name: string;
  // Keys the artist's Suite so the crest matches their slips and bands.
  artistId: string;
  size?: number;
  // Overrides the suite's tone (e.g. to sit on a band of the same ink).
  tone?: InkTone;
  className?: string;
  // When false the crest is decoration next to a visible name.
  label?: boolean;
}) {
  const ink = INK[tone ?? suiteFor(artistId).tone];
  const tiny = size < 24;
  const letters = monogram(name, size < 40 ? 1 : 2);

  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label ? `${name} crest` : undefined}
      aria-hidden={label ? undefined : true}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full font-display leading-none font-bold select-none",
        ink.fill,
        ink.text,
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * (letters.length > 1 ? 0.36 : 0.46))),
        letterSpacing: letters.length > 1 ? "-0.04em" : undefined,
      }}
    >
      {tiny ? null : (
        <span
          aria-hidden="true"
          className={cn("absolute rounded-full border", ink.rule)}
          style={{ inset: Math.max(2, Math.round(size * 0.09)), borderWidth: size >= 64 ? 2 : 1 }}
        />
      )}
      <span className="relative">{letters}</span>
    </span>
  );
}
