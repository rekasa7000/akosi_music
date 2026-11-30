"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CreditCardIcon,
  ExternalLinkIcon,
  Layers3Icon,
  Loader2Icon,
  LockIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
} from "lucide-react";
import * as api from "@/lib/admin-api";
import { Crest, ObiBand, RunTile, catalogCode, suiteFor } from "@/components/kazari";
import { HeroStatRow, HeroStatTile } from "@/components/dash/hero-stat-tile";
import { SWEEPS } from "@/lib/foil-sweeps";
import { AdminShell } from "@/components/admin/admin-shell";
import { CoverUploader } from "@/components/admin/catalog/cover-uploader";
import { NewTrackDialog } from "@/components/admin/catalog/new-track-dialog";
import { PreviewPanel } from "@/components/admin/catalog/preview-panel";
import { EditTrackDialog } from "@/components/admin/catalog/edit-track-dialog";
import { TrackPlayer } from "@/components/admin/track-player";
import { LifecycleMenu } from "@/components/admin/catalog/lifecycle-actions";
import { cn } from "@/lib/utils";

// READY is the expected, default state for a track — flagging it on
// every row is noise, not information. Only the exceptional states
// (still processing, failed) earn a badge; see operate.md's "accent
// color for state indicators only."
const EXCEPTIONAL_STATUS_LABEL: Record<string, string> = {
  PROCESSING: "Processing…",
  FAILED: "Failed",
};

export default function ReleaseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [release, setRelease] = useState<api.ReleaseWithTracks | null>(null);
  const [artist, setArtist] = useState<api.Artist | null>(null);
  const [notFound, setNotFound] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const [titleDirty, setTitleDirty] = useState(false);
  const [titleBusy, setTitleBusy] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<api.PlayResponse & { trackId: string }>();
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);

  useEffect(() => {
    api.getRelease(params.id).then(setRelease).catch(() => setNotFound(true));
  }, [params.id]);

  async function handlePlay(track: { id: string }) {
    if (playing?.trackId === track.id) {
      setPlaying(undefined);
      return;
    }
    setLoadingTrackId(track.id);
    try {
      const playback = await api.getTrackPlayUrl(track.id);
      setPlaying({ ...playback, trackId: track.id });
    } finally {
      setLoadingTrackId(null);
    }
  }

  // Plays per track come from the artist detail (the release endpoint
  // doesn't carry them); the card runs from the same summary the Cards
  // page uses, filtered to this release.
  const [plays, setPlays] = useState<Map<string, number>>(new Map());
  const [runs, setRuns] = useState<api.CardRun[] | null>(null);
  // The release's most-played track sets the scale for the play bars.
  const maxPlays = Math.max(1, ...plays.values());

  useEffect(() => {
    if (!release) return;
    api.getArtist(release.artistId).then((detail) => {
      setArtist(detail);
      const mine = detail.releases.find((r) => r.id === release.id);
      setPlays(new Map((mine?.tracks ?? []).map((t) => [t.id, t.playCount])));
    });
    api.listCardRuns().then((all) => setRuns(all.filter((r) => r.releaseId === release.id)));
    // Refetch only when the release identity changes, not on every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [release?.id, release?.artistId]);

  async function saveTitle() {
    if (!release) return;
    const title = titleRef.current?.value.trim() ?? "";
    if (!title || title === release.title) {
      setTitleDirty(false);
      return;
    }
    setTitleError(null);
    setTitleBusy(true);
    try {
      const updated = await api.updateRelease(release.id, { title });
      setRelease({ ...release, ...updated });
      setTitleDirty(false);
    } catch (err) {
      setTitleError(err instanceof api.AdminApiError ? err.message : "Something went wrong.");
    } finally {
      setTitleBusy(false);
    }
  }

  return (
    <AdminShell>
      {notFound ? (
        <p className="p-8 text-sm text-akosi-muted-fg">Release not found.</p>
      ) : !release ? (
        <p className="p-8 text-sm text-akosi-muted-fg">Loading…</p>
      ) : (
        <main className="px-4 py-6 sm:px-8 sm:py-10">
          <div className="mb-8 flex items-center justify-between">
            <Link
              href={`/admin/artists/${release.artistId}`}
              className="inline-flex items-center gap-1.5 text-sm text-akosi-muted-fg transition-colors hover:text-akosi-fg"
            >
              <ArrowLeftIcon className="size-3.5" />
              Back to artist
            </Link>
            <div className="flex items-center gap-3">
              {!release.deletedAt ? (
                <a
                  href={`/p/${release.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Opens the real tap-card page on this device — nothing shows until a valid card code is entered, same as a fan"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-akosi-accent-2 hover:underline"
                >
                  Open on this device
                  <ExternalLinkIcon className="size-3.5" />
                </a>
              ) : null}
              <LifecycleMenu
                deletedAt={release.deletedAt}
                itemLabel="release"
                getCascadeCounts={() => api.getReleaseCascadeCounts(release.id)}
                onArchive={async () => {
                  // Archiving cascades to this release's tracks (and
                  // revokes their cards) — refetch rather than merge so
                  // the track list reflects that, not just the release
                  // row itself.
                  await api.archiveRelease(release.id);
                  setRelease(await api.getRelease(release.id));
                }}
                onRestore={async () => {
                  await api.restoreRelease(release.id);
                  setRelease(await api.getRelease(release.id));
                }}
                onDeletePermanently={async () => {
                  await api.deleteReleasePermanently(release.id);
                  router.push(`/admin/artists/${release.artistId}`);
                }}
              />
            </div>
          </div>

          {release.deletedAt ? (
            <p className="mb-8 rounded-xl border border-akosi-accent-2/30 bg-akosi-accent-2/10 px-4 py-2.5 text-sm text-akosi-accent-2">
              This release is archived — hidden from fans until restored.
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_21rem]">
          <div className="min-w-0">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-[18rem_1fr]">
            {/* The header object: the cover with its obi laid across it —
                title, catalog code, artist. Still the upload target. */}
            <CoverUploader
              purpose="release-cover"
              uploadMedia={api.uploadMedia}
              currentKey={release.coverImageKey}
              currentUrl={release.coverUrl}
              fallback={
                  <div className="absolute inset-0" style={{ background: SWEEPS[suiteFor(release.artistId).sweep] }}>
                    <div className="akosi-foil-grain absolute inset-0" />
                    <div className="absolute inset-0 bg-linear-to-br from-black/45 via-black/10 to-transparent" />
                    <p className="absolute top-[26%] right-[8%] left-[8%] line-clamp-2 font-display text-4xl leading-[0.9] font-bold tracking-tight break-words text-white lowercase">
                      {release.title}
                    </p>
                    <span className="absolute top-3 right-3 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-medium text-white/85">
                      {release.coverImageKey ? "Cover missing — re-upload" : "Add cover art"}
                    </span>
                  </div>
              }
              overlay={
                <>
                <ObiBand
                  title={release.title}
                  code={catalogCode(release.id)}
                  status={`${artist?.name ?? "…"} · ${release.tracks.length} track${release.tracks.length === 1 ? "" : "s"}`}
                  tone={suiteFor(release.artistId).tone}
                  lead={
                    artist ? (
                      <Crest
                        name={artist.name}
                        artistId={release.artistId}
                        size={28}
                        label={false}
                        tone={suiteFor(release.artistId).tone === "fg" ? "accent" : "fg"}
                      />
                    ) : null
                  }
                  className="-inset-x-px bottom-[10%]"
                />
                </>
              }
              onUploaded={async (coverImageKey) => {
                const updated = await api.updateRelease(release.id, { coverImageKey });
                setRelease({ ...release, ...updated });
              }}
            />

            <div className="space-y-5">
              <div>
                <input
                  ref={titleRef}
                  defaultValue={release.title}
                  onChange={() => setTitleDirty(true)}
                  onBlur={saveTitle}
                  placeholder="Untitled release"
                  className="w-full min-w-0 truncate bg-transparent font-display text-3xl font-bold tracking-tight text-akosi-fg outline-none placeholder:text-akosi-muted-fg sm:text-4xl 2xl:text-5xl"
                  title={release.title}
                />
                <div className="mt-1 flex items-center gap-2 text-sm text-akosi-muted-fg">
                  {titleBusy ? <span>Saving…</span> : null}
                  {titleDirty && !titleBusy ? <span>Click away to save</span> : null}
                  {titleError ? <span className="text-akosi-accent-2">{titleError}</span> : null}
                </div>
              </div>

              <p className="text-sm text-akosi-muted-fg">
                Release · <span className="font-mono tracking-wider">{catalogCode(release.id)}</span>
              </p>

              {artist ? (
                <Link
                  href={`/admin/artists/${release.artistId}`}
                  className="inline-flex min-h-11 items-center gap-2.5 text-lg text-akosi-muted-fg hover:text-akosi-fg"
                >
                  <Crest name={artist.name} artistId={release.artistId} size={28} label={false} />
                  {artist.name}
                </Link>
              ) : (
                <p className="text-lg text-akosi-muted-fg">…</p>
              )}
            </div>
          </div>

          <div className="mt-8">
            <HeroStatRow cols={3}>
              <HeroStatTile
                label="Plays"
                value={[...plays.values()].reduce((n, v) => n + v, 0)}
                icon={PlayIcon}
                sweep="ember"
                tilt={-1}
              />
              <HeroStatTile
                label="Cards pressed"
                value={runs ? runs.reduce((n, r) => n + r.count, 0) : 0}
                icon={CreditCardIcon}
                sweep="plum"
                delay={60}
                // The screen's single highlight: how many have owners.
                highlight={Boolean(runs && runs.some((r) => r.claimedCount > 0))}
                highlightNote={runs ? `${runs.reduce((n, r) => n + r.claimedCount, 0)} claimed` : undefined}
              />
              <HeroStatTile
                label="Card runs"
                value={runs?.length ?? 0}
                icon={Layers3Icon}
                sweep="flare"
                tilt={1}
                delay={120}
              />
            </HeroStatRow>
          </div>

          <section className="mt-10">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold">
                Tracks {release.tracks.length > 0 ? `(${release.tracks.length})` : ""}
              </h2>
              <div className="flex items-center gap-4">
                <Link
                  href="/admin/cards"
                  className="text-sm font-medium text-akosi-accent-2 hover:underline"
                >
                  Manage cards
                </Link>
                {!release.deletedAt ? (
                  <NewTrackDialog
                    releaseId={release.id}
                    nextTrackNumber={release.tracks.length + 1}
                    uploadMedia={api.uploadMedia}
                    createTrack={api.createTrack}
                    onCreated={(track) =>
                      setRelease({
                        ...release,
                        tracks: [
                          ...release.tracks,
                          {
                            id: track.id,
                            title: track.title,
                            trackNumber: track.trackNumber,
                            mediaType: track.mediaType,
                            status: track.status,
                            lyrics: track.lyrics,
                            coverImageKey: track.coverImageKey,
                            cardCount: 0,
                            locked: false,
                            deletedAt: null,
                          },
                        ],
                      })
                    }
                  />
                ) : null}
              </div>
            </div>

            {release.tracks.length > 0 ? (
              <div className="mb-8 space-y-3">
                {release.tracks.map((track, i) => {
                  const isPlaying = playing?.trackId === track.id;
                  const isLoading = loadingTrackId === track.id;
                  const exceptionalStatus = EXCEPTIONAL_STATUS_LABEL[track.status];
                  const hasMeta = Boolean(track.deletedAt || exceptionalStatus || track.locked);
                  const trackPlays = plays.get(track.id) ?? 0;
                  return (
                    <div
                      key={track.id}
                      className={cn(
                        "relative flex items-center gap-4 overflow-hidden rounded-xl border-2 border-akosi-fg/15 bg-akosi-surface py-3.5 pr-3 pl-4",
                        track.deletedAt && "opacity-60",
                      )}
                    >
                      <span className="w-5 shrink-0 text-right text-sm font-semibold tabular-nums text-akosi-muted-fg">
                        {track.trackNumber ?? i + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePlay(track)}
                        disabled={isLoading}
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-md transition-colors",
                          isPlaying
                            ? "bg-akosi-accent text-white"
                            : "bg-akosi-accent/10 text-akosi-accent-2 hover:bg-akosi-accent/20",
                        )}
                      >
                        {isLoading ? (
                          <Loader2Icon className="size-4 animate-spin" />
                        ) : isPlaying ? (
                          <PauseIcon className="size-4" />
                        ) : (
                          <PlayIcon className="size-4" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{track.title}</p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div aria-hidden="true" className="h-1 w-full max-w-64 overflow-hidden rounded-full bg-akosi-fg/10">
                            <div className="h-full rounded-full bg-akosi-chart-1" style={{ width: `${(trackPlays / maxPlays) * 100}%` }} />
                          </div>
                          {/* Phones print the count here, beside the bar. */}
                          <span className="shrink-0 text-xs tabular-nums text-akosi-muted-fg sm:hidden">{trackPlays}</span>
                        </div>
                        {/* Quiet inline meta, not a row of badges — only
                            the exceptional states earn the reader's
                            attention (operate.md: state indicators, not
                            decoration). */}
                        {hasMeta ? (
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs text-akosi-muted-fg">
                            {track.deletedAt ? <span className="text-akosi-accent-2">Archived</span> : null}
                            {exceptionalStatus ? <span>{exceptionalStatus}</span> : null}
                            {track.locked ? (
                              <span className="inline-flex items-center gap-1">
                                <LockIcon className="size-3" />
                                {track.cardCount} card{track.cardCount === 1 ? "" : "s"}
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                      <span className="hidden shrink-0 text-sm tabular-nums text-akosi-muted-fg sm:inline">
                        {trackPlays} play{trackPlays === 1 ? "" : "s"}
                      </span>
                      {!track.deletedAt ? (
                        <button
                          type="button"
                          onClick={() => setEditingTrackId(track.id)}
                          className="shrink-0 rounded-full p-2 text-akosi-muted-fg transition-colors hover:bg-akosi-fg/10 hover:text-akosi-fg"
                        >
                          <PencilIcon className="size-3.5" />
                          <span className="sr-only">Edit track</span>
                        </button>
                      ) : null}
                      <LifecycleMenu
                        deletedAt={track.deletedAt}
                        itemLabel="track"
                        size="sm"
                        getCascadeCounts={() => api.getTrackCascadeCounts(track.id)}
                        onArchive={async () => {
                          const updated = await api.archiveTrack(track.id);
                          setRelease({
                            ...release,
                            tracks: release.tracks.map((t) => (t.id === track.id ? { ...t, ...updated } : t)),
                          });
                        }}
                        onRestore={async () => {
                          const updated = await api.restoreTrack(track.id);
                          setRelease({
                            ...release,
                            tracks: release.tracks.map((t) => (t.id === track.id ? { ...t, ...updated } : t)),
                          });
                        }}
                        onDeletePermanently={async () => {
                          await api.deleteTrackPermanently(track.id);
                          setRelease({
                            ...release,
                            tracks: release.tracks.filter((t) => t.id !== track.id),
                          });
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mb-8 text-sm text-akosi-muted-fg">No tracks yet — add the first one.</p>
            )}
          </section>

          {runs && runs.length > 0 ? (
            <section className="mt-10" aria-labelledby="release-runs">
              <h2 id="release-runs" className="font-display text-xl font-bold">
                Card runs
              </h2>
              <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(9rem,11rem))] sm:gap-5">
                {runs.map((run) => (
                  <RunTile key={`${run.trackId}:${run.editionLabel ?? ""}`} run={run} />
                ))}
              </div>
            </section>
          ) : null}
          </div>

          <PreviewPanel
            title={release.title}
            artistName={artist?.name ?? ""}
            artistId={release.artistId}
            releaseId={release.id}
            coverUrl={release.coverUrl}
            tracks={release.tracks}
            getTrackPlayUrl={api.getTrackPlayUrl}
          />
          </div>
        </main>
      )}
      {playing ? (
        <TrackPlayer key={playing.trackId} playback={playing} onClose={() => setPlaying(undefined)} />
      ) : null}
      {release && editingTrackId ? (
        <EditTrackDialog
          track={release.tracks.find((t) => t.id === editingTrackId)!}
          open={true}
          onOpenChange={(next) => {
            if (!next) setEditingTrackId(null);
          }}
          uploadMedia={api.uploadMedia}
          updateTrack={api.updateTrack}
          onUpdated={(updated) =>
            setRelease({
              ...release,
              tracks: release.tracks.map((t) => (t.id === updated.id ? updated : t)),
            })
          }
        />
      ) : null}
    </AdminShell>
  );
}
