import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { INK, type InkTone } from "./suite";

// Obi: the paper band wrapped ACROSS a record's art, carrying what
// makes the release legible: title, catalog code (mono), and a status
// line ("tap to unlock", "sealed", a track count). Flat ink with hard
// edges and printed rules, never a gradient. Positioned by the parent
// (which must be `relative`); defaults to the lower third of the art.
const SIZES = {
  sm: { pad: "px-2 py-1.5", title: "text-[13px]", code: "text-[10px]", status: "text-[10px]" },
  md: { pad: "px-3 py-2", title: "text-base", code: "text-[10px]", status: "text-[10px]" },
  // Scales with the art it wraps (the nearest inline-size container),
  // so a 280px card and a full-bleed phone cover both read as one band.
  lg: {
    pad: "px-[clamp(0.75rem,4cqw,1.25rem)] py-[clamp(0.45rem,2.4cqw,0.8rem)]",
    title: "text-[clamp(1.05rem,6.5cqw,2rem)]",
    code: "text-[clamp(9px,2.7cqw,12px)]",
    status: "text-[clamp(9px,2.7cqw,12px)]",
  },
} as const;

export function ObiBand({
  title,
  code,
  status,
  tone = "accent",
  size = "md",
  lead,
  as: Title = "p",
  className,
}: {
  // Omitted for a sealed release — the band then prints status only.
  title?: string;
  code: string;
  status?: ReactNode;
  tone?: InkTone;
  size?: keyof typeof SIZES;
  // A mark printed at the band's leading edge (an artist Crest).
  lead?: ReactNode;
  as?: "p" | "h1" | "h2" | "h3";
  className?: string;
}) {
  const ink = INK[tone];
  const s = SIZES[size];
  const compact = size === "sm";
  const codeEl = (
    <span className={cn("shrink-0 font-mono leading-none tracking-wider opacity-90", s.code, !title && "ml-auto")}>
      {code}
    </span>
  );

  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-[14%] z-10 border-y-2 text-left",
        ink.fill,
        ink.text,
        ink.rule,
        className,
      )}
    >
      <div className={cn("flex min-w-0 items-center gap-2.5", s.pad)}>
        {lead ? <span className="shrink-0">{lead}</span> : null}
        <div className="min-w-0 flex-1">
          {/* Narrow bands (sm) give the title the whole first line and
              print the code at the end of the status line instead. */}
          <div className="flex min-w-0 items-baseline justify-between gap-2">
            {title ? (
              <Title
                className={cn(
                  "min-w-0 truncate font-display leading-tight font-bold tracking-tight lowercase",
                  s.title,
                )}
              >
                {title}
              </Title>
            ) : null}
            {!compact || !title ? codeEl : null}
          </div>
          {status ? (
            <div
              className={cn(
                "mt-1 flex min-w-0 items-baseline justify-between gap-2 border-t border-dashed pt-1",
                ink.rule,
              )}
            >
              <p
                className={cn(
                  "min-w-0 truncate font-display leading-none font-semibold uppercase",
                  compact ? "tracking-[0.08em]" : "tracking-[0.18em]",
                  s.status,
                )}
              >
                {status}
              </p>
              {compact && title ? codeEl : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
