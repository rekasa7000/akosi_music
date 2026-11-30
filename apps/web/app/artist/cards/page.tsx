"use client";

import { useEffect, useMemo, useState } from "react";
import { plural } from "@/lib/plural";
import * as api from "@/lib/artist-api";
import { ArtistShell } from "@/components/artist/artist-shell";
import { PageHeader } from "@/components/dash/page-header";
import { EmptyState } from "@/components/dash/empty-state";
import { StatusStamp } from "@/components/dash/status-stamp";
import { CardSlip } from "@/components/kazari";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function provisionedLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// A provisioned card rendered as the physical object it stands for: a
// slip in this artist's suite, the public serial on its band (the uid —
// the unlock code — never reaches this page), ownership in the corner.
function CardTile({ card, idx, me }: { card: api.ArtistCard; idx: number; me: api.Me }) {
  // Sampled once per mount rather than read live — Date.now() is an
  // impure read, and a badge that's already showing doesn't need to
  // flip off mid-session just because the tile re-rendered. A lazy
  // useState initializer (not useMemo, which can re-run) is the
  // pattern React's purity check recognizes as "evaluated once."
  const [now] = useState(() => Date.now());
  const isNew = now - new Date(card.provisionedAt).getTime() < WEEK_MS;
  const revoked = card.status === "REVOKED";

  return (
    <li className="akosi-rise min-w-0" style={{ animationDelay: `${Math.min(idx, 8) * 50}ms` }}>
      <CardSlip
        card={{
          ...card,
          artistId: me.artistId,
          artistName: me.artistName,
          editionLabel: card.editionLabel ?? "Standard edition",
        }}
        code={`Nº ${card.serial}`}
        tilt={[-1.5, 1, 0, 1.5, -1][idx % 5]}
        // The screen's single highlight: freshly provisioned cards.
        flag={isNew && !revoked ? <StatusStamp tone="highlight">New</StatusStamp> : null}
      />
      <p className="mt-1 truncate px-0.5 text-xs text-akosi-muted-fg">{provisionedLabel(card.provisionedAt)}</p>
    </li>
  );
}

export default function ArtistCardsPage() {
  const [cards, setCards] = useState<api.ArtistCard[] | null>(null);
  const [me, setMe] = useState<api.Me | null>(null);

  useEffect(() => {
    api.listCards().then(setCards);
    api.me().then(setMe).catch(() => {});
  }, []);

  const grouped = useMemo(() => {
    if (!cards) return null;
    const map = new Map<string, api.ArtistCard[]>();
    for (const card of cards) {
      const key = `${card.releaseTitle} — ${card.trackTitle}`;
      map.set(key, [...(map.get(key) ?? []), card]);
    }
    return [...map.entries()];
  }, [cards]);

  return (
    <ArtistShell>
      <div className="px-4 py-6 sm:px-8 sm:py-10">
        <PageHeader
          eyebrow="akosi artist portal"
          title="my cards"
          word="drops"
          description="Every physical card out there with your music on it, edition by edition."
          meta={
            cards
              ? [plural(cards.length, "card"), `${cards.filter((c) => c.status === "CLAIMED").length} claimed`]
              : undefined
          }
        />

        <div className="mt-6">
          {grouped === null || me === null ? (
            <p className="text-sm text-akosi-muted-fg">Loading…</p>
          ) : grouped.length === 0 ? (
            <EmptyState
              title="no cards in the world yet"
              body="Cards are hand-provisioned by the akosi team, release by release. Get your tracks uploaded and ready — that's what a card unlocks."
              sweep="ember"
            />
          ) : (
            <div className="space-y-10">
              {grouped.map(([label, groupCards]) => (
                <section key={label}>
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold">{label}</h2>
                    <p className="text-sm text-akosi-muted-fg tabular-nums">
                      {groupCards.filter((c) => c.status !== "REVOKED").length}/{groupCards.length} active
                    </p>
                  </div>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-6 gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
                    {groupCards.map((card, idx) => (
                      <CardTile key={card.id} card={card} idx={idx} me={me} />
                    ))}
                  </ul>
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
