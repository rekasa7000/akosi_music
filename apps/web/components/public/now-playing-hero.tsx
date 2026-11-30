"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2Icon, MusicIcon, PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon } from "lucide-react";
import type { MediaType } from "@/lib/public-api";
import { AkosiWordmark } from "@/components/admin/wordmark";
import { Crest, ObiBand, Seal, catalogCode, suiteFor } from "@/components/kazari";
import { cn } from "@/lib/utils";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function ProgressBar({
  value,
  max,
  onSeek,
}: {
  value: number;
  max: number;
  onSeek: (time: number) => void;
}) {
  const barRef = useRef<HTMLDivElement>(null);

  function handleSeek(clientX: number) {
    const bar = barRef.current;
    if (!bar || max <= 0) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onSeek(ratio * max);
  }

  const pct = max > 0 ? (value / max) * 100 : 0;

  // The visible bar is thin; the hit area around it is a full 44px so
  // a thumb can land a seek on a phone. Arrow keys nudge by 5s.
  return (
    <div
      ref={barRef}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
      aria-valuetext={`${formatTime(value)} of ${formatTime(max)}`}
      onClick={(e) => handleSeek(e.clientX)}
      onKeyDown={(e) => {
        if (max <= 0) return;
        if (e.key === "ArrowRight") onSeek(Math.min(max, value + 5));
        else if (e.key === "ArrowLeft") onSeek(Math.max(0, value - 5));
        else return;
        e.preventDefault();
      }}
      className="group relative flex h-11 w-full cursor-pointer items-center rounded-sm"
    >
      <div className="relative h-1.5 w-full rounded-full bg-white/20">
        <div className="absolute inset-y-0 left-0 rounded-full bg-akosi-accent-2" style={{ width: `${pct}%` }} />
        <div
          className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-akosi-accent-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function NowPlayingHero({
  url,
  mediaType,
  title,
  artistName,
  artistId,
  releaseId,
  coverUrl,
  justUnlocked = false,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  onError,
  className,
  logoClassName,
}: {
  url: string;
  mediaType: MediaType;
  title: string;
  artistName: string;
  // Key the artist's crest/suite and the release's catalog code.
  artistId?: string;
  releaseId?: string;
  coverUrl: string | null;
  // The track was redeemed this visit: the seal stamps down once.
  justUnlocked?: boolean;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  onError?: () => void;
  // Overrides the root's height/aspect sizing — the real tap page wants
  // this to fill the device viewport (the default, min-h-dvh), but the
  // admin preview panel embeds this same component inside a small fixed
  // phone-bezel mockup where dvh units would blow straight through the
  // mock's bounds, so it passes a container-relative size instead.
  className?: string;
  logoClassName?: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  // Separate from isPlaying — "buffering" covers the stretch between
  // mount and the first frame actually being ready (including a later
  // re-buffer mid-playback), which otherwise renders identically to
  // "idle, not yet pressed" and reads as a frozen player on a slow
  // connection (the "matagal magload" report).
  const [isBuffering, setIsBuffering] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [coverBroken, setCoverBroken] = useState(false);

  useEffect(() => {
    const el = mediaType === "AUDIO" ? audioRef.current : videoRef.current;
    if (!el) return;

    const onTime = () => setCurrentTime(el.currentTime);
    const onLoaded = () => setDuration(el.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    // Without this, a bad/expired presigned URL or a storage-side
    // failure leaves the player sitting on its initial paused state
    // forever — no error ever reaches the fan, it just looks stuck.
    const onMediaError = () => onError?.();
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onLoaded);
    el.addEventListener("durationchange", onLoaded);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("waiting", onWaiting);
    el.addEventListener("canplay", onCanPlay);
    el.addEventListener("playing", onCanPlay);
    el.addEventListener("error", onMediaError);

    // Autoplay-with-sound is routinely blocked unless it chains
    // directly off a user gesture — starting muted then unmuting right
    // after playback begins is the standard workaround, same pattern
    // as the admin player.
    el.muted = true;
    el.play()
      .then(() => {
        el.muted = false;
      })
      .catch(() => {
        // Autoplay can be legitimately blocked (no user gesture yet) —
        // that's fine, the play button still works. A real load/decode
        // failure is reported separately via the "error" event above.
        setIsBuffering(false);
      });

    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onLoaded);
      el.removeEventListener("durationchange", onLoaded);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("waiting", onWaiting);
      el.removeEventListener("canplay", onCanPlay);
      el.removeEventListener("playing", onCanPlay);
      el.removeEventListener("error", onMediaError);
    };
  }, [mediaType, onError]);

  function togglePlay() {
    const el = mediaType === "AUDIO" ? audioRef.current : videoRef.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  function seek(time: number) {
    const el = mediaType === "AUDIO" ? audioRef.current : videoRef.current;
    if (!el) return;
    el.currentTime = time;
    setCurrentTime(time);
  }

  const showCoverImage = coverUrl && !coverBroken;
  const suite = artistId ? suiteFor(artistId) : null;
  const tone = suite?.tone ?? "fg";

  // Full-bleed "now playing" screen — the cover art fills essentially
  // the whole phone viewport. The obi is laid ACROSS the art, carrying
  // title, catalog code, and the artist (with their crest); the seal
  // over the top corner says this playback is verified as yours. The
  // controls under the band are plain: big targets, no ornament.
  return (
    <div className={cn("@container relative w-full overflow-hidden bg-black", className ?? "min-h-dvh")}>
      {/* The logo sits in front of the cover photo itself, not in a
          separate bar above it — the photo goes edge-to-edge behind it,
          with just enough of a top scrim to keep the wordmark legible. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center gap-1 bg-linear-to-b from-black/70 via-black/15 to-transparent pt-5 pb-10"
      >
        <AkosiWordmark className={logoClassName} />
        <span className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium tracking-wide text-white/85 uppercase">
          Beta
        </span>
      </div>

      {/* Verified playback: the owner's seal, stamped over the art. */}
      <div className="absolute top-[13%] right-[6%] z-20">
        <Seal label="yours" detail="verified" size="md" stampIn={justUnlocked} />
      </div>

      {mediaType === "AUDIO" ? (
        <>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio ref={audioRef} src={url} className="hidden" />
          {showCoverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt=""
              className="absolute inset-0 size-full object-cover"
              onError={() => setCoverBroken(true)}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-akosi-accent/30 to-akosi-accent-2/30 text-akosi-fg/40">
              <MusicIcon className="size-24" strokeWidth={1} />
            </div>
          )}
        </>
      ) : (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video ref={videoRef} src={url} className="absolute inset-0 size-full object-cover" controls={false} playsInline />
      )}

      {/* Scrim — guarantees the overlaid controls stay legible
          regardless of how bright or busy the photo underneath is. */}
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/90 via-black/10 to-black/35" />

      <div className="absolute inset-x-0 bottom-0 pb-8">
        <ObiBand
          as="h1"
          title={title}
          code={releaseId ? catalogCode(releaseId) : "AK"}
          status={artistName}
          tone={tone}
          size="lg"
          lead={
            artistId ? (
              <Crest
                name={artistName}
                artistId={artistId}
                tone={tone === "fg" ? "accent" : "fg"}
                size={36}
                label={false}
              />
            ) : null
          }
          className="relative inset-auto bottom-auto"
        />

        <div className="mt-4 px-5">
          <ProgressBar value={currentTime} max={duration} onSeek={seek} />
          <div className="-mt-1 flex items-center justify-between text-xs tabular-nums text-white/75">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Previous track"
            className={cn(
              "flex size-12 items-center justify-center rounded-full text-white transition-opacity",
              !hasPrev && "opacity-30",
            )}
          >
            <SkipBackIcon className="size-6" fill="currentColor" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            disabled={isBuffering && !isPlaying}
            aria-label={isBuffering ? "Loading" : isPlaying ? "Pause" : "Play"}
            className="flex size-16 items-center justify-center rounded-full border-2 border-white/25 bg-akosi-accent text-white shadow-[4px_4px_0_0_rgba(0,0,0,0.55)] transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-80"
          >
            {isBuffering ? (
              <Loader2Icon className="size-7 animate-spin" />
            ) : isPlaying ? (
              <PauseIcon className="size-7" fill="currentColor" />
            ) : (
              <PlayIcon className="size-7 translate-x-0.5" fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!hasNext}
            aria-label="Next track"
            className={cn(
              "flex size-12 items-center justify-center rounded-full text-white transition-opacity",
              !hasNext && "opacity-30",
            )}
          >
            <SkipForwardIcon className="size-6" fill="currentColor" />
          </button>
        </div>
      </div>
    </div>
  );
}
