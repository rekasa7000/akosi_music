import { cn } from "@/lib/utils";

// Seal (hanko / shuin): the vermilion proof of ownership. StatusStamp's
// accent tone promoted to its own object: a squared, double-ruled
// block in seal red (--akosi-accent), flat ink with hard edges. It is
// only ever stamped on a card that has an owner (CLAIMED, whether
// admin-recorded or fan-claimed) or on verified playback — never as
// decoration.
const SIZES = {
  // Inline in a table row or caption: reads like a stamp.
  sm: "min-h-5 px-1.5 py-0.5 text-[10px] gap-1 rounded-[3px] [--seal-inset:2px]",
  // A slip's seal corner.
  md: "size-14 flex-col text-[11px] rounded-[5px] [--seal-inset:3px]",
  // The unlock ceremony.
  lg: "size-28 flex-col text-base rounded-[8px] [--seal-inset:5px]",
} as const;

export function Seal({
  label = "Claimed",
  detail,
  size = "sm",
  rotate = true,
  stampIn = false,
  className,
}: {
  label?: string;
  // A second printed line: who recorded it, or when ("admin", "fan").
  detail?: string;
  size?: keyof typeof SIZES;
  // Hare surfaces tilt the seal; ke surfaces (table rows) keep it flat.
  rotate?: boolean;
  // Plays the stamp-down micro-interaction once on mount.
  stampIn?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "akosi-seal relative inline-flex shrink-0 items-center justify-center text-center font-display leading-none font-bold tracking-wide text-white uppercase",
        // Hare: the ink is a masked layer below (pressed, ragged). Ke:
        // a flat, hard-edged block.
        rotate ? "isolate" : "border-2 border-akosi-accent bg-akosi-accent",
        SIZES[size],
        rotate && (size === "sm" ? "-rotate-2" : "-rotate-6"),
        stampIn && "akosi-stamp-in",
        className,
      )}
    >
      {rotate ? (
        <span aria-hidden="true" className="akosi-ink absolute inset-0 -z-10 bg-akosi-accent" />
      ) : null}
      {size === "sm" ? null : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-[2px] border border-white/70"
          style={{ inset: "var(--seal-inset)" }}
        />
      )}
      <span className="relative">{label}</span>
      {detail ? (
        <span
          className={cn(
            "relative font-mono font-medium tracking-normal normal-case",
            size === "sm" ? "opacity-80" : "mt-1 text-[max(9px,0.72em)] opacity-90",
          )}
        >
          {size === "sm" ? `· ${detail}` : detail}
        </span>
      ) : null}
    </span>
  );
}
