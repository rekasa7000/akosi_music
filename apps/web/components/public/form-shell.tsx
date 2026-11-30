"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AkosiWordmark } from "@/components/admin/wordmark";
import { ThemeToggle } from "@/components/admin/theme-toggle";
import { StatusStamp } from "@/components/dash/status-stamp";
import { catalogCode } from "@/components/kazari";

// Shell for the fan-facing forms (/feedback, /report). One hare strip —
// grain, the page's word cropped in outline, a stamp naming the form,
// and what the note is filed against: the release's catalog code when
// the fan came from a track, otherwise the date it's being filed. The form body
// below stays a calm ke surface.
export function PublicFormShell({
  word,
  stamp,
  tone,
  releaseId,
  children,
}: {
  word: string;
  stamp: string;
  tone: "accent" | "accent-2";
  releaseId?: string | null;
  children: ReactNode;
}) {
  // Sampled once (lazy initializer), not read on every render.
  const [filedOn] = useState(() =>
    new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
  );
  return (
    <div className="min-h-dvh bg-akosi-bg font-sans text-akosi-fg">
      <header className="flex items-center justify-between border-b-2 border-akosi-fg/15 px-4 py-4 sm:px-6 sm:py-5 lg:px-10">
        <Link href="/">
          <AkosiWordmark />
        </Link>
        <ThemeToggle />
      </header>

      <div className="relative overflow-hidden border-b-2 border-dashed border-akosi-fg/20 bg-akosi-surface">
        <span
          aria-hidden="true"
          className="akosi-header-word pointer-events-none absolute -right-3 bottom-[-0.32em] text-[clamp(5rem,26vw,11rem)] whitespace-nowrap select-none"
        >
          {word}
        </span>
        <div aria-hidden="true" className="akosi-grain pointer-events-none absolute inset-0" />
        <div className="relative mx-auto flex min-h-24 max-w-lg items-end justify-between gap-3 px-6 pt-8 pb-5 lg:px-10">
          <StatusStamp tone={tone} className="text-xs">
            {stamp}
          </StatusStamp>
          <span className="rounded-sm bg-akosi-surface px-1.5 py-0.5 font-mono text-xs tracking-wider text-akosi-muted-fg" suppressHydrationWarning>
            {releaseId ? `re: ${catalogCode(releaseId)}` : `filed ${filedOn}`}
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-lg px-6 py-10 lg:px-10">{children}</main>
    </div>
  );
}
