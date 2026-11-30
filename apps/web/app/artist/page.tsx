"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DiscIcon, HeartIcon, PlayIcon, WalletCardsIcon } from "lucide-react";
import * as api from "@/lib/artist-api";
import { ArtistShell } from "@/components/artist/artist-shell";
import { PageHeader } from "@/components/dash/page-header";
import { Crest, ReleaseTile, RunTile } from "@/components/kazari";
import { TrendChart } from "@/components/dash/trend-chart";
import { CardsStatusBar } from "@/components/dash/cards-status-bar";
import { buildRuns, type ArtistRun } from "@/lib/artist-runs";
import Link from "next/link";
import { ActivityMarquee } from "@/components/dash/activity-marquee";
import { HeroStatRow, HeroStatTile } from "@/components/dash/hero-stat-tile";
import { EmptyState } from "@/components/dash/empty-state";
import { NewReleaseDialog } from "@/components/artist/new-release-dialog";
import { LifecycleMenu } from "@/components/admin/catalog/lifecycle-actions";
import { cn } from "@/lib/utils";
import { plural } from "@/lib/plural";

export default function ArtistDashboardPage() {
  const router = useRouter();
  const [me, setMe] = useState<api.Me | null>(null);
  const [stats, setStats] = useState<api.ArtistStats | null>(null);
  const [releases, setReleases] = useState<api.ReleaseSummary[] | null>(null);
  const [archived, setArchived] = useState(false);

  // The artist's cards, grouped into runs for the "your pressings" panel.
  const [runs, setRuns] = useState<ArtistRun[] | null>(null);

  useEffect(() => {
    api.me().then(setMe).catch(() => {});
    api.getStats().then(setStats);
    api.listCards().then((cards) => setRuns(buildRuns(cards).sort((a, b) => b.newest - a.newest)));
  }, []);

  // Same "adjusting state when a prop changes" pattern as the admin
  // artists list — clears the stale page in the same render the
  // Active/Archived toggle flips, instead of a setState inside the effect.
  const [prevArchived, setPrevArchived] = useState(archived);
  if (archived !== prevArchived) {
    setPrevArchived(archived);
    setReleases(null);
  }

  useEffect(() => {
    api.listReleases({ archived }).then(setReleases);
  }, [archived]);

  function goToNewRelease(release: api.Release) {
    router.push(`/artist/releases/${release.id}`);
  }

  function removeFromList(id: string) {
    setReleases((prev) => prev?.filter((r) => r.id !== id) ?? prev);
  }

  // Latest-activity ticker — real numbers only, zeros skipped.
  const tickerItems = stats
    ? [
        stats.playsToday > 0 ? `${stats.playsToday} plays today` : null,
        stats.totalPlays > 0 ? `${stats.totalPlays.toLocaleString()} plays all-time` : null,
        stats.ownerCount > 0 ? `${stats.ownerCount} card owner${stats.ownerCount === 1 ? "" : "s"}` : null,
        stats.cardsByStatus.UNCLAIMED > 0 ? `${stats.cardsByStatus.UNCLAIMED} cards still unclaimed` : null,
        releases?.[0] ? `latest release: ${releases[0].title}` : null,
      ].filter((item): item is string => item !== null)
    : [];

  const firstName = me?.artistName.split(/\s+/)[0] ?? null;

  return (
    <ArtistShell>
      <div className="px-4 py-6 sm:px-8 sm:py-10">
        {/* Hero greeting — the artist's own name is the headline act,
            their crest stamped beside it, live facts on the stub. */}
        <PageHeader
          still={tickerItems.length > 0}
          eyebrow="akosi artist portal"
          word={me?.artistName ?? "akosi"}
          lead={me ? <Crest name={me.artistName} artistId={me.artistId} size={72} /> : null}
          title={
            firstName ? (
              <>
                good to see you,
                <br />
                <span className="text-akosi-accent-2">{me!.artistName}</span>
              </>
            ) : (
              "welcome back"
            )
          }
          description="Tonight's numbers — your releases, your cards, your crowd."
          meta={
            stats
              ? [
                  plural(stats.releaseCount, "release"),
                  plural(stats.cardCount, "card"),
                  plural(stats.ownerCount, "owner"),
                ]
              : undefined
          }
          actions={<NewReleaseDialog onCreated={goToNewRelease} />}
        />

        {tickerItems.length > 0 ? (
          <div className="mt-4">
            <ActivityMarquee items={tickerItems} />
          </div>
        ) : null}

        {stats === null ? (
          <p className="mt-8 text-sm text-akosi-muted-fg">Loading…</p>
        ) : (
          <div className="mt-6">
            <HeroStatRow>
              {/* The screen's single highlight: today's plays, stamped
                  on the plays tile. */}
              <HeroStatTile
                label="Plays"
                value={stats.totalPlays}
                icon={PlayIcon}
                sweep="ember"
                tilt={-2}
                highlight
                highlightNote={`${stats.playsToday.toLocaleString()} today`}
              />
              <HeroStatTile
                label="Card owners"
                value={stats.ownerCount}
                icon={HeartIcon}
                sweep="plum"
                delay={60}
              />
              <HeroStatTile
                label="Cards in the world"
                value={stats.cardCount}
                icon={WalletCardsIcon}
                sweep="flare"
                tilt={1}
                delay={120}
              />
              <HeroStatTile
                label="Releases"
                value={stats.releaseCount}
                icon={DiscIcon}
                sweep="plum"
                delay={180}
              />
            </HeroStatRow>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-8">
        {stats ? <TrendChart data={stats.playsByDay} title="Plays · last 14 days" /> : null}

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Your releases</h2>
            <div className="flex gap-2 text-sm">
              {([false, true] as const).map((isArchived) => (
                <button
                  key={String(isArchived)}
                  type="button"
                  onClick={() => setArchived(isArchived)}
                  className={cn(
                    "min-h-11 rounded-full px-4 py-1.5 font-medium transition-colors",
                    archived === isArchived
                      ? "bg-akosi-accent-2/15 text-akosi-accent-2"
                      : "text-akosi-muted-fg hover:text-akosi-fg",
                  )}
                >
                  {isArchived ? "Archived" : "Active"}
                </button>
              ))}
            </div>
          </div>
          {releases === null || me === null ? (
            <p className="text-sm text-akosi-muted-fg">Loading…</p>
          ) : releases.length === 0 ? (
            archived ? (
              <p className="text-sm text-akosi-muted-fg">No archived releases.</p>
            ) : (
              <EmptyState
                title="your stage is set"
                body="No releases yet. Create your first one, add tracks, and your cards get something to unlock."
                sweep="plum"
                cta={<NewReleaseDialog onCreated={goToNewRelease} />}
              />
            )
          ) : (
            // Your collection: each release as its record, banded by its obi.
            <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-5 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
              {releases.map((release, idx) => (
                <div key={release.id} className="akosi-rise min-w-0" style={{ animationDelay: `${Math.min(idx, 8) * 50}ms` }}>
                  <ReleaseTile
                    release={{ ...release, artistId: me.artistId, artistName: me.artistName }}
                    href={`/artist/releases/${release.id}`}
                    showArtist={false}
                    overlay={
                  <div className="rounded-full bg-akosi-surface">
                    <LifecycleMenu
                      deletedAt={release.deletedAt}
                      itemLabel="release"
                      size="sm"
                      getCascadeCounts={() => api.getReleaseCascadeCounts(release.id)}
                      onArchive={async () => {
                        await api.archiveRelease(release.id);
                        removeFromList(release.id);
                      }}
                      onRestore={async () => {
                        await api.restoreRelease(release.id);
                        if (archived) removeFromList(release.id);
                      }}
                    />
                  </div>
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>
        </div>

        <aside className="space-y-6">
          <CardsStatusBar byStatus={stats?.cardsByStatus ?? { UNCLAIMED: 0, CLAIMED: 0, REVOKED: 0 }} />

          <div className="rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-base font-medium">Your pressings</p>
              <Link href="/artist/cards" className="text-xs font-medium text-akosi-accent-2 hover:underline">
                View all
              </Link>
            </div>
            {runs === null || me === null ? (
              <p className="text-sm text-akosi-muted-fg">Loading…</p>
            ) : runs.length === 0 ? (
              <p className="text-sm text-akosi-muted-fg">
                No cards pressed yet — the akosi team provisions runs against your ready tracks.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {runs.slice(0, 4).map((run) => (
                  <RunTile key={run.key} run={{ ...run, artistId: me.artistId, artistName: me.artistName }} />
                ))}
              </div>
            )}
          </div>

          <Link
            href="/artist/fans"
            className="flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-akosi-accent-2/40 bg-akosi-accent-2/5 p-5 transition-colors hover:border-akosi-accent-2"
          >
            <span>
              <span className="block font-display text-sm font-medium text-akosi-accent-2">Your crowd</span>
              <span className="mt-1 block text-sm text-akosi-muted-fg">
                {stats ? `${stats.ownerCount} card owner${stats.ownerCount === 1 ? "" : "s"} so far` : "Loading…"}
              </span>
            </span>
            <HeartIcon className="size-5 shrink-0 text-akosi-accent-2" />
          </Link>
        </aside>
        </div>
      </div>
    </ArtistShell>
  );
}
