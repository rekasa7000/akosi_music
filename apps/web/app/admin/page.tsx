"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCardIcon, DiscIcon, PlayIcon, UsersIcon } from "lucide-react";
import * as api from "@/lib/admin-api";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/dash/page-header";
import { ActivityMarquee } from "@/components/dash/activity-marquee";
import { HeroStatRow, HeroStatTile } from "@/components/dash/hero-stat-tile";
import { TrendChart } from "@/components/dash/trend-chart";
import { EmptyState } from "@/components/dash/empty-state";
import { Crest, ReleaseSlip } from "@/components/kazari";
import { NewArtistDialog } from "@/components/admin/catalog/new-artist-dialog";
import { NewReleaseDialog } from "@/components/admin/catalog/new-release-dialog";
import { cn } from "@/lib/utils";
import { plural } from "@/lib/plural";

function CardsStatusBar({ byStatus }: { byStatus: api.Stats["cardsByStatus"] }) {
  const total = byStatus.UNCLAIMED + byStatus.CLAIMED + byStatus.REVOKED;
  const segments = [
    { key: "UNCLAIMED", label: "Unclaimed", value: byStatus.UNCLAIMED, className: "bg-akosi-accent-2" },
    { key: "CLAIMED", label: "Claimed", value: byStatus.CLAIMED, className: "bg-akosi-accent" },
    { key: "REVOKED", label: "Revoked", value: byStatus.REVOKED, className: "bg-akosi-fg/25" },
  ] as const;

  return (
    <div className="rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface p-5">
      <p className="font-display text-base font-medium">Cards by status</p>
      {total === 0 ? (
        <p className="mt-3 text-sm text-akosi-muted-fg">No cards provisioned yet.</p>
      ) : (
        <>
          <div className="mt-4 flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-akosi-bg">
            {segments.map((s) =>
              s.value > 0 ? (
                <div key={s.key} className={s.className} style={{ width: `${(s.value / total) * 100}%` }} />
              ) : null,
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {segments.map((s) => (
              <div key={s.key} className="flex items-center gap-1.5 text-sm">
                <span className={cn("size-2.5 rounded-full", s.className)} />
                <span className="font-medium text-akosi-fg tabular-nums">{s.value}</span>
                <span className="text-akosi-muted-fg">{s.label}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<api.Stats | null>(null);
  const [artists, setArtists] = useState<api.ArtistWithCounts[] | null>(null);
  const [releases, setReleases] = useState<api.ReleaseSummary[] | null>(null);

  useEffect(() => {
    api.getStats().then(setStats);
    api.listArtists().then(setArtists);
    api.listReleases().then(setReleases);
  }, []);

  function refreshStats() {
    api.getStats().then(setStats);
  }

  // Straight to the release page after creation — that's where the
  // cover art and tracks actually get added, so there's no point
  // landing back on the dashboard first.
  function goToNewRelease(release: api.Release) {
    router.push(`/admin/releases/${release.id}`);
  }

  // Live-activity strip: real numbers only, skipping anything at zero —
  // an honest ticker, not invented hype.
  const tickerItems = stats
    ? [
        stats.playsToday > 0 ? `${stats.playsToday} plays today` : null,
        stats.totalPlays > 0 ? `${stats.totalPlays.toLocaleString()} plays all-time` : null,
        stats.cardsByStatus.CLAIMED > 0 ? `${stats.cardsByStatus.CLAIMED} cards claimed` : null,
        stats.cardsByStatus.UNCLAIMED > 0 ? `${stats.cardsByStatus.UNCLAIMED} cards awaiting owners` : null,
        stats.artistCount > 0 ? `${stats.artistCount} artists on the roster` : null,
        releases?.[0] ? `latest release: ${releases[0].title}` : null,
      ].filter((item): item is string => item !== null)
    : [];

  return (
    <AdminShell>
      <div className="px-4 py-6 sm:px-8 sm:py-10">
        <PageHeader
          still={tickerItems.length > 0}
          eyebrow="akosi admin"
          title="overview"
          description="Run the platform — roster, catalog, cards."
          meta={
            stats
              ? [
                  plural(stats.artistCount, "artist"),
                  plural(stats.releaseCount, "release"),
                  plural(stats.trackCount, "track"),
                  plural(stats.cardCount, "card"),
                ]
              : undefined
          }
          actions={
            artists ? (
              <>
                <NewArtistDialog
                  onCreated={(a) => {
                    setArtists([{ ...a, releaseCount: 0, trackCount: 0 }, ...artists]);
                    refreshStats();
                  }}
                />
                <NewReleaseDialog artists={artists} onCreated={goToNewRelease} />
              </>
            ) : null
          }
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
              {/* The screen's single highlight: today's play count,
                  stamped on the plays tile. */}
              <HeroStatTile
                label="Total plays"
                value={stats.totalPlays}
                icon={PlayIcon}
                sweep="ember"
                tilt={-2}
                highlight
                highlightNote={`${stats.playsToday.toLocaleString()} today`}
              />
              <HeroStatTile label="Artists" value={stats.artistCount} icon={UsersIcon} sweep="plum" delay={60} />
              <HeroStatTile
                label="Cards claimed"
                value={stats.cardsByStatus.CLAIMED}
                icon={CreditCardIcon}
                sweep="flare"
                tilt={1}
                delay={120}
              />
              <HeroStatTile label="Releases" value={stats.releaseCount} icon={DiscIcon} sweep="plum" delay={180} />
            </HeroStatRow>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
          <section className="min-w-0 space-y-6">
            {stats ? <TrendChart data={stats.playsByDay} title="Plays · last 14 days" /> : null}

            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Recent releases</h2>
              </div>
              {releases === null ? (
                <p className="text-sm text-akosi-muted-fg">Loading…</p>
              ) : releases.length === 0 ? (
                <EmptyState
                  title="no releases yet"
                  body="The catalog starts with one release. Create it, add tracks, then provision cards against them."
                  cta={artists ? <NewReleaseDialog artists={artists} onCreated={goToNewRelease} /> : undefined}
                />
              ) : (
                // The collection strip: the latest releases printed as
                // slips, each in its artist's suite — a swipeable row on
                // phones, one even row from tablet up.
                <div className="-mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pt-1 pb-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-6 xl:grid-cols-5 2xl:grid-cols-6">
                  {releases.slice(0, 6).map((release, idx) => (
                    <ReleaseSlip
                      key={release.id}
                      release={release}
                      href={`/admin/releases/${release.id}`}
                      tilt={[-1.5, 1, 0, 1.5, -1, 0.5][idx % 6]}
                      className={cn("akosi-rise w-28 shrink-0 snap-start sm:w-auto", idx === 5 && "xl:hidden 2xl:block")}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <aside className="space-y-6">
            <CardsStatusBar byStatus={stats?.cardsByStatus ?? { UNCLAIMED: 0, CLAIMED: 0, REVOKED: 0 }} />

            <div className="rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-display text-base font-medium">Artists</p>
                <Link href="/admin/artists" className="text-xs font-medium text-akosi-accent-2 hover:underline">
                  View all
                </Link>
              </div>
              {artists === null ? (
                <p className="text-sm text-akosi-muted-fg">Loading…</p>
              ) : artists.length === 0 ? (
                <p className="text-sm text-akosi-muted-fg">No artists yet.</p>
              ) : (
                <ul className="space-y-3">
                  {artists.slice(0, 5).map((artist) => (
                    <li key={artist.id}>
                      <Link
                        href={`/admin/artists/${artist.id}`}
                        className="flex min-h-11 items-center gap-2.5 hover:text-akosi-accent-2"
                      >
                        <Crest name={artist.name} artistId={artist.id} size={32} label={false} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{artist.name}</span>
                        <span className="shrink-0 text-xs text-akosi-muted-fg tabular-nums">
                          {artist.trackCount} track{artist.trackCount === 1 ? "" : "s"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border-2 border-dashed border-akosi-accent-2/40 bg-akosi-accent-2/5 p-5">
              <div className="mb-2 flex items-center gap-2 text-akosi-accent-2">
                <CreditCardIcon className="size-4" />
                <p className="font-display text-sm font-medium">Manage cards</p>
              </div>
              <p className="text-sm text-akosi-muted-fg">
                Provision a card and assign it to a track to gate playback.
              </p>
              <Link
                href="/admin/cards"
                className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-akosi-accent-2 hover:underline"
              >
                Go to Cards
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </AdminShell>
  );
}
