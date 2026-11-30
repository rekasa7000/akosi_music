import type { ReactNode } from "react";
import { AkosiWordmark } from "./wordmark";
import { StageLight } from "./stage-light";
import { ThemeToggle } from "./theme-toggle";
import { CardObject } from "@/components/kazari";
import { cn } from "@/lib/utils";

// The backstage door: the StageLight is the page's one ambient moment.
// The form is printed on a ticket — notched both sides, a flat seal-red
// stub naming the door you're at, torn off along a dashed perforation —
// lifted off the floor by a hard plum offset. Cards wait crisp in the
// wings (no blur, no glass). Everything decorative is aria-hidden and
// pointer-events-none; the inputs inside stay a calm ke surface.
export function AuthShell({
  eyebrow = "akosi · backstage",
  children,
}: {
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-16 font-sans text-akosi-fg">
      <StageLight />

      {/* The wings — cards waiting just offstage. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <CardObject side="back" rotate={-12} className="absolute top-[8%] -left-16 hidden w-52 lg:block" />
        <CardObject sweep="plum" art="/cards/sample-5.webp" rotate={9} className="absolute -right-14 bottom-[8%] hidden w-56 lg:block" />
        <CardObject side="back" rotate={14} className="absolute -top-24 right-[8%] hidden w-36 md:block" />
      </div>

      <span
        aria-hidden="true"
        className="akosi-header-word pointer-events-none absolute bottom-[-0.3em] left-1/2 -translate-x-1/2 text-[clamp(6rem,26vw,18rem)] whitespace-nowrap select-none"
      >
        akosi
      </span>
      <div aria-hidden="true" className="akosi-grain pointer-events-none absolute inset-0" />

      <ThemeToggle className="absolute top-4 right-4 z-10" />

      <div className="akosi-rise relative flex w-full max-w-sm flex-col items-center gap-8">
        <AkosiWordmark size="lg" priority />
        <div className="relative w-full">
          <div
            aria-hidden="true"
            className="akosi-ticket absolute inset-0 translate-x-2 translate-y-2 rounded-3xl bg-[var(--akosi-plum-shadow)] [--akosi-notch:1.4rem]"
          />
          <div className="akosi-ticket relative overflow-hidden rounded-3xl border-2 border-akosi-fg/15 bg-akosi-surface">
            <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-akosi-fg/25 bg-akosi-accent px-6 py-3 text-white sm:px-8">
              <p className="min-w-0 truncate font-display text-xs font-bold tracking-[0.2em] uppercase">{eyebrow}</p>
              <span aria-hidden="true" className="font-display text-base leading-none">
                ♪
              </span>
            </div>
            <div className="p-6 sm:p-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-6 space-y-1.5">
      <h1 className="font-display text-3xl leading-[0.95] font-bold tracking-tight lowercase text-akosi-fg">
        {title}
      </h1>
      {description ? (
        <p className="text-sm text-akosi-muted-fg">{description}</p>
      ) : null}
    </div>
  );
}

const SETUP_STEPS = ["email", "verify", "password", "authenticator"] as const;

export function SetupProgress({ index }: { index: number }) {
  return (
    <div className="mb-8 flex items-center gap-1.5">
      {SETUP_STEPS.map((label, i) => (
        <div key={label} className="flex-1">
          <div
            className={cn(
              "h-0.75 rounded-full transition-colors duration-500",
              i <= index ? "bg-akosi-accent-2" : "bg-akosi-fg/15",
            )}
          />
        </div>
      ))}
    </div>
  );
}
