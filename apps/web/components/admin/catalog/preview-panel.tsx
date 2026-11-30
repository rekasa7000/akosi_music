"use client";

import { useState } from "react";
import { KeyRoundIcon, Loader2Icon, MusicIcon, PauseIcon, PlayIcon } from "lucide-react";
import { AkosiWordmark } from "@/components/admin/wordmark";
import { NowPlayingHero } from "@/components/public/now-playing-hero";
import { cn } from "@/lib/utils";

type MediaType = "AUDIO" | "VIDEO";

type PreviewTrack = {
  id: string;
  title: string;
  trackNumber: number | null;
  mediaType: MediaType;
  status: string;
};

type PlayResponse = {
  url: string;
  mediaType: MediaType;
  title: string;
  artistName: string;
  releaseTitle: string;
  coverUrl: string | null;
  lyrics: string | null;
};

// Exactly what a fan sees after a valid card unlocks this release —
// same NowPlayingHero component the real tap page renders, so this
// can't drift from the real design. Plays real audio via the admin's
// own authenticated preview route (api.getTrackPlayUrl), the same one
// that already bypasses the card-unlock gate for admin QA — no new
// public surface, nothing that touches the sealed/unsealed release API.
export function PreviewPanel({
  title,
  artistName,
  artistId,
  releaseId,
  coverUrl,
  tracks,
  getTrackPlayUrl,
}: {
  title: string;
  artistName: string;
  // Print the same crest, band ink, and catalog code a fan sees.
  artistId?: string;
  releaseId?: string;
  coverUrl: string | null;
  tracks: PreviewTrack[];
  getTrackPlayUrl: (id: string) => Promise<PlayResponse>;
}) {
  const [nowPlayingId, setNowPlayingId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<PlayResponse | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // A fan only ever sees READY tracks — PROCESSING/FAILED ones aren't
  // real yet, so the preview shouldn't offer them either.
  const playable = tracks.filter((t) => t.status === "READY");
  const currentIndex = playable.findIndex((t) => t.id === nowPlayingId);

  async function play(trackId: string) {
    if (nowPlayingId === trackId) {
      setNowPlayingId(null);
      setPlayback(null);
      return;
    }
    setError(null);
    setPlayback(null);
    setNowPlayingId(trackId);
    setLoadingId(trackId);
    try {
      const p = await getTrackPlayUrl(trackId);
      setPlayback(p);
    } catch {
      setError("Couldn't load this track.");
      setNowPlayingId(null);
    } finally {
      setLoadingId(null);
    }
  }

  function playAt(index: number) {
    if (index < 0 || index >= playable.length) return;
    play(playable[index].id);
  }

  return (
    <div className="lg:sticky lg:top-10">
      <p className="mb-3 text-sm font-medium tracking-wide text-akosi-muted-fg uppercase">Fan preview</p>

      {/* The phone itself — a bezel is the fastest way to say "this is
          what your phone screen looks like," not a UI chrome element
          that needs its own states/accessibility, so a plain styled
          div is the right tool here, not a component. */}
      <div className="mx-auto w-full max-w-[21rem] rounded-[2.75rem] border-[10px] border-black bg-black shadow-2xl">
        <div className="dark relative aspect-[9/19] overflow-hidden rounded-[2rem] bg-akosi-bg">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 z-20 flex justify-center pt-1.5">
            <div className="h-4 w-24 rounded-full bg-black" />
          </div>
          <div className="flex h-full flex-col overflow-y-auto font-sans text-akosi-fg">
            {/* NowPlayingHero renders its own logo in front of the cover
                photo — this header is only for the non-playing states,
                so the two never stack. */}
            {!(playback && nowPlayingId) ? (
              <header className="flex shrink-0 flex-col items-center gap-1 pt-7 pb-2">
                <AkosiWordmark className="h-5" />
                <span className="rounded-full bg-akosi-fg/10 px-1.5 py-0.5 text-[8px] font-medium tracking-wide text-akosi-muted-fg uppercase">
                  Beta
                </span>
              </header>
            ) : null}

            {playback && nowPlayingId ? (
              <NowPlayingHero
                key={nowPlayingId}
                url={playback.url}
                mediaType={playback.mediaType}
                title={playback.title}
                artistName={playback.artistName}
                artistId={artistId}
                releaseId={releaseId}
                coverUrl={playback.coverUrl}
                onPrev={() => playAt(currentIndex - 1)}
                onNext={() => playAt(currentIndex + 1)}
                hasPrev={currentIndex > 0}
                hasNext={currentIndex >= 0 && currentIndex < playable.length - 1}
                onError={() => {
                  setError("Couldn't play this track.");
                  setPlayback(null);
                  setNowPlayingId(null);
                }}
                // The real page gives this min-h-dvh (the device's full
                // viewport) — inside this fixed-size phone mockup that
                // would overflow the frame entirely. The mockup's own
                // frame is already a believable phone aspect ratio
                // (aspect-[9/19] on the parent), so filling 100% of
                // *that* instead reproduces the real full-bleed-photo
                // proportions — title/controls as a thin strip at the
                // bottom, not squashed into a short square. Matches the
                // real page's behavior of scrolling past the hero to
                // reach the tracklist below.
                className="h-full w-full shrink-0"
                logoClassName="h-5"
              />
            ) : (
              <div className="px-5 pt-3">
                <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br from-akosi-accent/20 to-akosi-accent-2/20">
                  {coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={coverUrl} alt="" className="size-full object-cover opacity-30 blur-sm" />
                  ) : null}
                  <div className="absolute flex size-14 items-center justify-center rounded-full bg-akosi-bg/80 text-akosi-fg/70">
                    <KeyRoundIcon className="size-6" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="mt-4 text-center">
                  <p className="truncate text-base font-semibold">{title}</p>
                  <p className="mt-0.5 truncate text-xs text-akosi-muted-fg">{artistName}</p>
                </div>
              </div>
            )}

            {playable.length > 0 ? (
              <div className="mt-4 border-t-2 border-akosi-fg/10">
                {playable.map((track, i) => {
                  const isCurrent = track.id === nowPlayingId;
                  const isLoading = loadingId === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => play(track.id)}
                      className="flex w-full items-center gap-3 px-5 py-2.5 text-left"
                    >
                      <span
                        className={cn(
                          "w-4 shrink-0 text-xs tabular-nums",
                          isCurrent ? "text-akosi-accent-2" : "text-akosi-muted-fg",
                        )}
                      >
                        {track.trackNumber ?? i + 1}
                      </span>
                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate text-sm font-medium",
                          isCurrent ? "text-akosi-accent-2" : "text-akosi-fg",
                        )}
                      >
                        {track.title}
                      </span>
                      {isLoading ? (
                        <Loader2Icon className="size-3.5 shrink-0 animate-spin text-akosi-muted-fg" />
                      ) : isCurrent ? (
                        <PauseIcon className="size-3.5 shrink-0 text-akosi-accent-2" fill="currentColor" />
                      ) : (
                        <PlayIcon className="size-3.5 shrink-0 text-akosi-muted-fg" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <MusicIcon className="size-6 text-akosi-fg/30" strokeWidth={1.5} />
                <p className="text-xs text-akosi-muted-fg">No tracks ready to preview yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {error ? <p className="mt-3 text-center text-xs text-akosi-accent-2">{error}</p> : null}
      <p className="mt-3 text-center text-xs text-akosi-muted-fg">
        A real fan sees this only after entering a card&apos;s code — nothing here is public.
      </p>
    </div>
  );
}
