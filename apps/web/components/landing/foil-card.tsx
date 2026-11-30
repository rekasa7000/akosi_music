import type { ReactNode } from "react";
import { NfcIcon } from "lucide-react";
import { SWEEPS, type SweepName } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";

// The one recurring visual motif — a stylized take on the physical
// card itself, not a generic gradient panel. Fixed, saturated sweeps
// regardless of light/dark: a printed card's foil doesn't change with
// the room lighting. Depth is paper stacking (hard plum offset), not a
// soft drop shadow. Children are printed on top of the card: an
// ObiBand across it, a Seal stamped over its edge.
export function FoilCard({
  sweep = "ember",
  rotate = 0,
  stacked = true,
  className,
  children,
}: {
  sweep?: SweepName;
  rotate?: number;
  // Hard offset shadow; off for cards that sit inside other paper.
  stacked?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[8/5] w-full rounded-[1.25rem] [container-type:inline-size]",
        stacked && "shadow-[8px_8px_0_0_var(--akosi-plum-shadow)]",
        className,
      )}
      style={{ background: SWEEPS[sweep], transform: rotate ? `rotate(${rotate}deg)` : undefined }}
    >
      <div className="absolute inset-0 rounded-[1.25rem] bg-linear-to-br from-white/35 via-transparent to-black/10 shadow-[inset_0_2px_0_rgba(255,255,255,0.25)]" />
      <div aria-hidden="true" className="akosi-foil-grain pointer-events-none absolute inset-0 rounded-[1.25rem]" />
      <div className="absolute top-[14%] left-[8%] h-[16%] w-[15%] rounded-[0.3rem] bg-black/25 ring-1 ring-white/30" />
      <NfcIcon className="absolute top-[14%] right-[8%] size-[13%] text-white/80" strokeWidth={1.75} />
      <span
        className="absolute bottom-[12%] left-[8%] font-display leading-none font-medium text-white"
        style={{ fontSize: "5cqw" }}
      >
        akosi <span aria-hidden>♪</span>
      </span>
      {children}
    </div>
  );
}
