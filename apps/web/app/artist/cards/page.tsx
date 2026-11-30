"use client";

import { useEffect, useMemo, useState } from "react";
import { plural } from "@/lib/plural";
import * as api from "@/lib/artist-api";
import { ArtistShell } from "@/components/artist/artist-shell";
import { PageHeader } from "@/components/dash/page-header";
import { EmptyState } from "@/components/dash/empty-state";
import { StatusStamp } from "@/components/dash/status-stamp";
import { RunSlip, Seal } from "@/components/kazari";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function provisionedLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// A run — one track, one edition label, typically ~100 cards — is
// what an artist actually presses, so the page prints one pile of
// slips per run with its serials in a calm ledger beside it, instead
// of a tile for every card.
type Run = {
  key: string;
  trackTitle: string;
  releaseTitle: string;
  editionLabel: string | null;
  cards: api.ArtistCard[];
  count: number;
  claimedCount: number;
  revokedCount: number;
  newest: number;
};

function buildRuns(cards: api.ArtistCard[]): Run[] {
  const map = new Map<string, Run>();
  for (const card of cards) {
    const key = `${card.releaseTitle}\u0001${card.trackTitle}\u0001${card.editionLabel ?? ""}`;
    let run = map.get(key);
    if (!run) {
      run = {
        key,
        trackTitle: card.trackTitle,
        releaseTitle: card.releaseTitle,
        editionLabel: card.editionLabel,
        cards: [],
        count: 0,
        claimedCount: 0,
        revokedCount: 0,
        newest: 0,
      };
      map.set(key, run);
    }
    run.cards.push(card);
    run.count += 1;
    if (card.status === "CLAIMED") run.claimedCount += 1;
    if (card.status === "REVOKED") run.revokedCount += 1;
    run.newest = Math.max(run.newest, new Date(card.provisionedAt).getTime());
  }
  return [...map.values()];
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

export default function ArtistCardsPage() {
  const [cards, setCards] = useState<api.ArtistCard[] | null>(null);
  const [me, setMe] = useState<api.Me | null>(null);
  // Sampled once — "new" is judged against page load, not re-read live.
  const [now] = useState(() => Date.now());

  useEffect(() => {
    api.listCards().then(setCards);
    api.me().then(setMe).catch(() => {});
  }, []);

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
              {runs.map((run, i) => (
                <section
                  key={run.key}
                  aria-label={`${run.trackTitle}, ${run.editionLabel ?? "Standard edition"}`}
                  className="grid grid-cols-1 gap-6 sm:grid-cols-[9rem_1fr] sm:gap-8"
                >
                  <div className="mx-auto w-36 sm:mx-0 sm:w-auto">
                    <RunSlip
                      run={{ ...run, artistId: me.artistId, artistName: me.artistName }}
                      tilt={i % 2 === 0 ? -1.5 : 1}
                      flag={run.key === newestKey ? <StatusStamp tone="highlight">New</StatusStamp> : null}
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold tracking-tight">
                      {run.releaseTitle} — {run.trackTitle}
                    </h2>
                    <p className="mt-0.5 mb-4 text-sm text-akosi-muted-fg">
                      {run.editionLabel ?? "Standard edition"} · {plural(run.count, "card")}
                    </p>
                    <SerialLedger cards={run.cards} />
                  </div>
                </section>
              ))}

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
