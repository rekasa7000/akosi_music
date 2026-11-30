"use client";

import { useEffect, useMemo, useState } from "react";
import { NfcIcon } from "lucide-react";
import { plural } from "@/lib/plural";
import * as api from "@/lib/artist-api";
import { buildRuns, type ArtistRun } from "@/lib/artist-runs";
import { FOIL_SWEEPS } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";
import { ArtistShell } from "@/components/artist/artist-shell";
import { PageHeader } from "@/components/dash/page-header";
import { EmptyState } from "@/components/dash/empty-state";
import { CARD_STATUS_TONE, StatusStamp } from "@/components/dash/status-stamp";
import { RunTile, Seal } from "@/components/kazari";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function provisionedLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function SerialLedger({ cards }: { cards: api.ArtistCard[] }) {
  return (
    <div className="relative max-h-80 overflow-y-auto rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Serials in this run</caption>
        <thead className="sticky top-0 bg-akosi-surface">
          <tr className="border-b-2 border-akosi-fg/10 text-xs tracking-wide text-akosi-muted-fg uppercase">
            <th scope="col" className="py-2.5 pr-3 pl-4 font-semibold">Serial</th>
            <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
            <th scope="col" className="px-3 py-2.5 text-right font-semibold">Plays</th>
            <th scope="col" className="hidden py-2.5 pr-4 pl-3 text-right font-semibold sm:table-cell">Pressed</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((card) => (
            <tr key={card.id} className="border-b border-akosi-fg/10 last:border-b-0">
              <th scope="row" className="py-2 pr-3 pl-4 font-mono font-medium tracking-wider whitespace-nowrap">
                Nº {card.serial}
              </th>
              <td className="px-3 py-2">
                {card.status === "CLAIMED" ? (
                  <Seal label="claimed" rotate={false} />
                ) : (
                  <StatusStamp tone={card.status === "REVOKED" ? "muted" : "accent-2"} rotate={false}>
                    {card.status === "REVOKED" ? "revoked" : "unclaimed"}
                  </StatusStamp>
                )}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">{card.playCount}</td>
              <td className="hidden py-2 pr-4 pl-3 text-right whitespace-nowrap text-akosi-muted-fg tabular-nums sm:table-cell">
                {provisionedLabel(card.provisionedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// The Cards view (restored from the original "my cards" page, which
// artists prefer): every card drawn as the physical object it stands
// for — foil sweep, ticket-stub notches, the track and release, the
// printed serial, and its status stamped on the frame. The serial is
// derived from the card's internal id; the uid (unlock code) never
// reaches this page.
function FoilCardTile({ card, idx }: { card: api.ArtistCard; idx: number }) {
  const revoked = card.status === "REVOKED";

  return (
    <li
      className={cn(
        "group akosi-rise relative transition-transform duration-300 lg:hover:rotate-0",
        idx % 3 === 0 ? "lg:-rotate-1" : idx % 3 === 2 ? "lg:rotate-1" : "",
        revoked && "opacity-60",
      )}
      style={{ animationDelay: `${Math.min(idx, 8) * 50}ms` }}
    >
      <div
        className="akosi-ticket relative aspect-[8/5] overflow-hidden rounded-[1.25rem] p-4 text-[#fff4e4] shadow-[6px_6px_0_0_var(--akosi-plum-shadow)]"
        style={{ background: FOIL_SWEEPS[idx % FOIL_SWEEPS.length] }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-br from-black/50 via-black/20 to-transparent"
        />
        <div aria-hidden="true" className="akosi-foil-grain pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="akosi-foil-shine pointer-events-none absolute inset-0" />
        <NfcIcon aria-hidden="true" className="absolute top-4 right-4 size-6 text-white/70" strokeWidth={1.75} />
        <div className="relative flex h-full flex-col justify-between">
          <div className="min-w-0 pr-8">
            <p className="truncate font-display text-lg leading-tight font-bold">{card.trackTitle}</p>
            <p className="truncate text-sm opacity-80">{card.releaseTitle}</p>
          </div>
          <div className="flex items-end justify-between gap-2">
            {/* A dedicated dark chip: one of the sweeps goes near-white in
                this corner, which made the serial unreadable against it. */}
            <p className="rounded-md bg-black/55 px-2 py-0.5 font-mono text-base font-semibold tracking-widest text-white">
              Nº {card.serial}
            </p>
            <span className="font-display text-xs opacity-80">akosi ♪</span>
          </div>
        </div>
      </div>
      {/* Stamps sit on the frame, not inside the data line. */}
      <div className="absolute -top-2 left-3 flex gap-1.5">
        {card.status === "CLAIMED" ? (
          <Seal label="claimed" />
        ) : (
          <StatusStamp tone={CARD_STATUS_TONE[card.status] ?? "muted"}>{card.status}</StatusStamp>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
        <span className="min-w-0 truncate text-akosi-muted-fg">
          {card.editionLabel ?? "Standard edition"} · {provisionedLabel(card.provisionedAt)}
        </span>
        <span className="shrink-0 font-medium tabular-nums">
          {card.playCount} play{card.playCount === 1 ? "" : "s"}
        </span>
      </div>
    </li>
  );
}

// A run can be ~100 cards; show a first handful and let the artist open
// the rest, so the page never turns into an endless wall of cards.
const CARDS_PREVIEW = 12;

// newestKey: the one run pressed in the last week, if any — it gets the
// screen's single teal "New" stamp on its heading (not one per card).
function CardsView({ runs, newestKey }: { runs: ArtistRun[]; newestKey: string | null }) {
  const [open, setOpen] = useState<Set<string>>(new Set());

  return (
    <div className="space-y-10">
      {runs.map((run) => {
        const expanded = open.has(run.key);
        const shown = expanded ? run.cards : run.cards.slice(0, CARDS_PREVIEW);
        return (
          <section key={run.key} aria-label={`${run.releaseTitle} — ${run.trackTitle}`}>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                {run.releaseTitle} — {run.trackTitle}
                {run.key === newestKey ? <StatusStamp tone="highlight">New</StatusStamp> : null}
              </h2>
              <p className="text-sm text-akosi-muted-fg tabular-nums">
                {run.editionLabel ?? "Standard edition"} · {run.count - run.revokedCount}/{run.count} active
              </p>
            </div>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {shown.map((card, idx) => (
                <FoilCardTile key={card.id} card={card} idx={idx} />
              ))}
            </ul>
            {run.cards.length > CARDS_PREVIEW ? (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setOpen((prev) => {
                      const next = new Set(prev);
                      if (expanded) next.delete(run.key);
                      else next.add(run.key);
                      return next;
                    })
                  }
                  className="min-h-11 rounded-full border-2 border-akosi-fg/15 px-5 text-sm font-medium text-akosi-fg transition-colors hover:border-akosi-accent-2/50"
                >
                  {expanded ? "Show fewer" : `Show all ${run.cards.length} cards`}
                </button>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

type View = "cards" | "runs";
const VIEW_KEY = "akosi:artist-cards-view";

export default function ArtistCardsPage() {
  const [cards, setCards] = useState<api.ArtistCard[] | null>(null);
  const [me, setMe] = useState<api.Me | null>(null);
  // Sampled once — "new" is judged against page load, not re-read live.
  const [now] = useState(() => Date.now());

  // Cards (each card drawn) by default; Runs (one tile per pressing
  // with its serials) for big drops. The choice is remembered per
  // browser — a convenience only, so storage failures are ignored.
  // Read once, lazily: nothing view-dependent renders until the cards
  // have loaded in the browser, so this can't mismatch the server render.
  const [view, setView] = useState<View>(() => {
    try {
      const saved = typeof window === "undefined" ? null : localStorage.getItem(VIEW_KEY);
      return saved === "runs" ? "runs" : "cards";
    } catch {
      return "cards";
    }
  });

  useEffect(() => {
    api.listCards().then(setCards);
    api.me().then(setMe).catch(() => {});
  }, []);

  function chooseView(next: View) {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {}
  }

  const runs = useMemo(() => (cards ? buildRuns(cards) : null), [cards]);
  // The screen's single highlight: only the most recently pressed run,
  // and only if it went out in the last week.
  const newestKey = useMemo(() => {
    if (!runs || runs.length === 0) return null;
    const newest = runs.reduce((a, b) => (b.newest > a.newest ? b : a));
    return now - newest.newest < WEEK_MS ? newest.key : null;
  }, [runs, now]);

  return (
    <ArtistShell>
      <div className="px-4 py-6 sm:px-8 sm:py-10">
        <PageHeader
          eyebrow="akosi artist portal"
          title="my cards"
          word="drops"
          description="Every physical card out there with your music on it, edition by edition."
          meta={
            cards && runs
              ? [
                  plural(runs.length, "run"),
                  plural(cards.length, "card"),
                  `${cards.filter((c) => c.status === "CLAIMED").length} claimed`,
                ]
              : undefined
          }
        />

        {runs && runs.length > 0 ? (
          <div role="group" aria-label="View" className="mt-6 inline-flex rounded-full border-2 border-akosi-fg/15 p-0.5 text-sm">
            {(["cards", "runs"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => chooseView(v)}
                className={cn(
                  "min-h-9 rounded-full px-4 font-medium capitalize transition-colors",
                  view === v ? "bg-akosi-accent text-white" : "text-akosi-muted-fg hover:text-akosi-fg",
                )}
              >
                {v}
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-6">
          {runs === null || me === null ? (
            <p className="text-sm text-akosi-muted-fg">Loading…</p>
          ) : runs.length === 0 ? (
            <EmptyState
              title="no cards in the world yet"
              body="Cards are hand-provisioned by the akosi team, release by release. Get your tracks uploaded and ready — that's what a card unlocks."
              sweep="ember"
            />
          ) : (
            <div className="space-y-12">
              {view === "cards" ? <CardsView runs={runs} newestKey={newestKey} /> : null}
              {view === "runs" ? runs.map((run) => (
                <section
                  key={run.key}
                  aria-label={`${run.releaseTitle} — ${run.trackTitle}, ${run.editionLabel ?? "Standard edition"}`}
                  className="grid grid-cols-[10rem_1fr] items-start gap-5 sm:grid-cols-[12rem_1fr] sm:gap-8"
                >
                  <RunTile
                    run={{ ...run, artistId: me.artistId, artistName: me.artistName }}
                    flag={run.key === newestKey ? <StatusStamp tone="highlight">New</StatusStamp> : null}
                  />
                  <SerialLedger cards={run.cards} />
                </section>
              )) : null}

              {/* Honest next-drop panel — provisioning stays with the
                  platform team for now; no self-serve flow is implied. */}
              <div className="rounded-2xl border-2 border-dashed border-akosi-accent-2/40 bg-akosi-accent-2/5 p-5">
                <p className="font-display text-sm font-medium text-akosi-accent-2">Planning a new drop?</p>
                <p className="mt-1 max-w-prose text-sm text-akosi-muted-fg">
                  New editions are provisioned by the akosi team against a track you&apos;ve uploaded. Get the
                  release ready here, then reach out and we&apos;ll press the cards.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </ArtistShell>
  );
}
