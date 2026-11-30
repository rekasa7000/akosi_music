import type { ReactNode } from "react";
import { StageLight } from "@/components/admin/stage-light";
import { cn } from "@/lib/utils";

// The hare frame for every dashboard page: the drifting stage light
// (the page's one ambient moment), a giant cropped background word in
// outlined display type, and a film-grain overlay. Across its top runs
// a flat seal-red stub — like the auth ticket's — printing which portal
// you're in and, on the right, the page's live facts (counts, totals).
// Everything decorative is aria-hidden and pointer-events-none — the
// data below this frame stays clean.
export function PageHeader({
  eyebrow,
  title,
  description,
  word,
  meta,
  lead,
  actions,
  still = false,
  className,
}: {
  // The portal this page belongs to, printed on the stub.
  eyebrow: string;
  // Usually the page name; may be a composed headline (artist greeting).
  title: ReactNode;
  description?: string;
  // The oversized cropped background word — defaults to the title.
  word?: string;
  // Real facts for the stub's right edge, one per entry ("11 artists",
  // "52 cards"). Each prints unbroken; wraps fall between facts.
  meta?: (string | null | false | undefined)[];
  // A mark set before the title (an artist Crest, a cover).
  lead?: ReactNode;
  actions?: ReactNode;
  // Hold the stage light when the page runs its marquee instead.
  still?: boolean;
  className?: string;
}) {
  const facts = (meta ?? []).filter((f): f is string => Boolean(f));
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border-2 border-akosi-fg/15",
        className,
      )}
    >
      <StageLight still={still} />
      <span
        aria-hidden="true"
        className="akosi-header-word pointer-events-none absolute -right-2 bottom-[-0.35em] text-[clamp(5rem,22vw,13rem)] whitespace-nowrap select-none"
      >
        {word ?? (typeof title === "string" ? title : "")}
      </span>
      <div aria-hidden="true" className="akosi-grain pointer-events-none absolute inset-0" />
      <div className="relative flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-2 border-dashed border-akosi-fg/20 bg-akosi-accent px-5 py-2 text-white sm:px-8">
        <p className="font-display text-[11px] font-bold tracking-[0.2em] uppercase">{eyebrow}</p>
        {facts.length > 0 ? (
          <p className="flex flex-wrap gap-x-2 font-display text-[11px] font-semibold tracking-[0.12em] uppercase tabular-nums opacity-90">
            {facts.map((fact, i) => (
              // The separator trails its fact, so a wrapped line never
              // starts with a stray dot.
              <span key={fact} className="whitespace-nowrap">
                {fact}
                {i < facts.length - 1 ? <span aria-hidden="true"> ·</span> : null}
              </span>
            ))}
          </p>
        ) : null}
      </div>
      <div className="relative flex flex-wrap items-end justify-between gap-4 px-5 py-7 sm:px-8 sm:py-9">
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          {lead ? <div className="shrink-0">{lead}</div> : null}
          <div className="min-w-0">
            <h1 className="font-display text-[clamp(2.25rem,7vw,3.5rem)] leading-[0.95] font-bold tracking-tight break-words lowercase">
              {title}
            </h1>
            {description ? (
              <p className="mt-2 max-w-prose text-base text-akosi-muted-fg">{description}</p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
