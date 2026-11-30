import type * as api from "@/lib/artist-api";

// A run — one track, one edition label, typically ~100 cards — is what
// an artist actually presses. Groups the artist's cards into runs, so
// pages print one tile per run instead of one per card.
export type ArtistRun = {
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

export function buildRuns(cards: api.ArtistCard[]): ArtistRun[] {
  const map = new Map<string, ArtistRun>();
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
