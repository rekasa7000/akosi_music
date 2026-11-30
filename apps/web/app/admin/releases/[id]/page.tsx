"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeftIcon, ExternalLinkIcon, Loader2Icon, LockIcon, PauseIcon, PencilIcon, PlayIcon } from "lucide-react";
import * as api from "@/lib/admin-api";
import { Crest, ObiBand, catalogCode, suiteFor } from "@/components/kazari";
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

  useEffect(() => {
    if (!release) return;
    api
      .listArtists()
      .then((artists) => setArtist(artists.find((a) => a.id === release.artistId) ?? null));
  }, [release?.artistId]);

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
          <div className="grid grid-cols-1 gap-10 border-b-2 border-akosi-fg/10 pb-10 sm:grid-cols-[18rem_1fr]">
            {/* The header object: the cover with its obi laid across it —
                title, catalog code, artist. Still the upload target. */}
            <CoverUploader
              purpose="release-cover"
              uploadMedia={api.uploadMedia}
              currentKey={release.coverImageKey}
              currentUrl={release.coverUrl}
              overlay={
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
              }
              onUploaded={async (coverImageKey) => {
                const updated = await api.updateRelease(release.id, { coverImageKey });
                setRelease({ ...release, ...updated });
              }}
            />

            <div className="space-y-5">
              <p className="flex items-center gap-3 font-display text-xs font-bold tracking-[0.2em] text-akosi-accent-2 uppercase">
                Release
                <span className="font-mono text-xs font-normal tracking-wider text-akosi-muted-fg normal-case">
                  {catalogCode(release.id)}
                </span>
              </p>

              <div>
                <input
                  ref={titleRef}
                  defaultValue={release.title}
                  onChange={() => setTitleDirty(true)}
                  onBlur={saveTitle}
                  placeholder="Untitled release"
                  className="w-full bg-transparent font-display text-3xl font-bold text-akosi-fg outline-none placeholder:text-akosi-muted-fg sm:text-5xl"
                />
                <div className="mt-1 flex items-center gap-2 text-sm text-akosi-muted-fg">
                  {titleBusy ? <span>Saving…</span> : null}
                  {titleDirty && !titleBusy ? <span>Click away to save</span> : null}
                  {titleError ? <span className="text-akosi-accent-2">{titleError}</span> : null}
                </div>
              </div>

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
