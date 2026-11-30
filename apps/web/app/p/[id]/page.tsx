"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangleIcon, KeyRoundIcon, LockIcon, MusicIcon, SmartphoneIcon } from "lucide-react";
import * as api from "@/lib/public-api";
import { AkosiWordmark } from "@/components/admin/wordmark";
import { CardObject, Crest, ObiBand, catalogCode, suiteFor } from "@/components/kazari";
import { StatusStamp } from "@/components/dash/status-stamp";
import { cn } from "@/lib/utils";
import { NowPlayingHero } from "@/components/public/now-playing-hero";
import { TapTracklist } from "@/components/public/tap-tracklist";
import { TapInfoPanel } from "@/components/public/tap-info-panel";
import { TrackCodeForm } from "@/components/public/track-code-form";
import { useIsMobileViewport } from "@/lib/use-mobile-viewport";

// The tap-landing route: the `id` in the URL identifies the release,
// not a card — it's the same URL for everyone who taps any card tied
// to this release, so it carries no unlock power on its own. Playback
// only unlocks once a fan types in the serial printed on their
// physical card via TrackCodeForm below; this page never auto-submits
// anything from the URL (docs/08-conventions.md, docs/05-nfc-authentication.md).
//
// Nothing about this release — artist name, release title, cover art,
// even the track titles — is shown to a visitor who hasn't already
// redeemed a card from it in this browser (GET /releases/:id returns
// a "sealed" shape until then). The card itself is the only way in:
// there is no browsable public catalog anywhere in this app. Once any
// one card from this release is redeemed, the full tracklist and
// artist identity become visible for navigating the rest of it.
//
// Fixed dark theme (the "dark" class forced on the root below,
// independent of the site-wide light/dark toggle) — a Now Playing
// screen reads as a dark surface regardless of viewer preference, the
// same way Spotify's now-playing view doesn't follow OS theme.
//
// Mobile-only per client instruction: there's no reliable server-side
// device signal for this route, so viewport width is the actual,
// checkable thing "mobile device" means here.

function DesktopBlocked() {
  return (
    <div className="dark flex min-h-dvh flex-col items-center justify-center gap-4 bg-akosi-bg px-6 text-center font-sans">
      <AkosiWordmark size="lg" />
      <div aria-hidden="true" className="relative mt-4 mb-6 w-32">
        <CardObject side="back" rotate={-4} />
        <span className="absolute -right-3 -bottom-3 flex size-12 items-center justify-center rounded-md border-2 border-akosi-fg/20 bg-akosi-surface text-akosi-accent-2">
          <SmartphoneIcon className="size-5" strokeWidth={1.75} />
        </span>
      </div>
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-akosi-fg lowercase">Open this on your phone</h1>
        <p className="mt-1.5 max-w-xs text-sm text-akosi-muted-fg">
          This page is the screen your card opens to — tap it with your phone to unlock the music.
        </p>
      </div>
    </div>
  );
}

export default function TapLandingPage() {
  const params = useParams<{ id: string }>();
  const isMobile = useIsMobileViewport();

  const [release, setRelease] = useState<api.PublicRelease | null>(null);
  const [nowPlayingId, setNowPlayingId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<api.PlayResponse | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [playbackAttempt, setPlaybackAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [justUnlockedId, setJustUnlockedId] = useState<string | null>(null);

  // Reset the previous track's playback in the same render that
  // notices the target changed (not in the fetch effect below), the
  // "adjusting state when a prop changes" pattern — no cascading
  // effect re-render, and no frame of the old track's URL.
  const playbackKey = `${nowPlayingId}:${playbackAttempt}`;
  const [prevPlaybackKey, setPrevPlaybackKey] = useState(playbackKey);
  if (playbackKey !== prevPlaybackKey) {
    setPrevPlaybackKey(playbackKey);
    setPlayback(null);
    setPlaybackError(null);
  }

  useEffect(() => {
    let cancelled = false;
    api
      .getRelease(params.id)
      .then((r) => {
        if (!cancelled) setRelease(r);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof api.PublicApiError ? err.message : "Something went wrong.");
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  useEffect(() => {
    if (!nowPlayingId) return;
    let cancelled = false;
    api
      .getTrackPlayUrl(nowPlayingId)
      .then((p) => {
        if (!cancelled) setPlayback(p);
      })
      .catch((err) => {
        if (cancelled) return;
        setPlayback(null);
        setPlaybackError(
          err instanceof api.PublicApiError ? err.message : "Couldn't load this track. Check your connection.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [nowPlayingId, playbackAttempt]);

  const tracks = release && !release.sealed ? release.tracks : [];
  const currentIndex = tracks.findIndex((t) => t.id === nowPlayingId);
  const nowPlayingTrack = currentIndex >= 0 ? tracks[currentIndex] : null;

  // A release's tracklist is small (a handful of tracks), so scanning
  // it on every render is cheap enough that memoizing would just be
  // ceremony — and an unstable `tracks` reference (new array each
  // render from the sealed/unsealed branch above) would defeat it anyway.
  let prevIndex = -1;
  for (let i = currentIndex - 1; i >= 0; i--) {
    if (!tracks[i].locked) {
      prevIndex = i;
      break;
    }
  }
  let nextIndex = -1;
  for (let i = currentIndex + 1; i < tracks.length; i++) {
    if (!tracks[i].locked) {
      nextIndex = i;
      break;
    }
  }

  async function handleUnlocked(redeemed: api.RedeemedTrack) {
    // Redeeming sets the fan-unlock cookie server-side — refetching
    // right after picks that up and returns the full unsealed release
    // (this track now showing locked: false) instead of hand-patching
    // the previous sealed/partial state in place.
    const fresh = await api.getRelease(params.id);
    // A card's serial is tied to one specific track on one specific
    // release — if someone types in a serial from a card for a
    // different release, the redeem call still succeeds server-side,
    // but the track it returns won't be in this release's tracklist.
    if (fresh.sealed || !fresh.tracks.some((t) => t.id === redeemed.id)) {
      throw new api.PublicApiError("That serial is for a different release.");
    }
    setRelease(fresh);
    setJustUnlockedId(redeemed.id);
    setNowPlayingId(redeemed.id);
  }

  // Avoid flashing the real page before the viewport is knowable, and
  // block anything that isn't phone-width per the client's instruction.
  if (isMobile === null) return null;
  if (isMobile === false) return <DesktopBlocked />;

  // NowPlayingHero renders its own logo in front of the cover photo —
  // showing this page-level header too would stack two logos on top
  // of each other.
  const showingHero = Boolean(playback && nowPlayingTrack);
  const code = catalogCode(params.id);

  return (
    <div className="dark min-h-dvh bg-akosi-bg font-sans text-akosi-fg">
      {!showingHero ? (
        <header className="flex flex-col items-center gap-1 pt-6 pb-2">
          <AkosiWordmark />
          <span className="rounded-full bg-akosi-fg/10 px-2 py-0.5 text-[10px] font-medium tracking-wide text-akosi-muted-fg uppercase">
            Beta
          </span>
        </header>
      ) : null}

      {error ? (
        <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-6 text-center">
          {/* A void card: the card itself, greyed, stamped as not working. */}
          <div aria-hidden="true" className="relative w-32">
            <CardObject side="back" rotate={-4} className="opacity-45" />
            <StatusStamp tone="muted" className="absolute -right-3 -bottom-3 bg-akosi-bg text-sm">
              <AlertTriangleIcon className="size-3.5" /> void
            </StatusStamp>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight lowercase">This card isn&apos;t working</h1>
            <p className="mt-1.5 text-sm text-akosi-muted-fg">{error}</p>
          </div>
        </div>
      ) : !release ? (
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className="text-sm text-akosi-muted-fg">Loading…</p>
        </div>
      ) : release.sealed ? (
        // Nothing identifying is known yet — no artist, no title, no
        // cover, not even track names. Just the card, its band printed
        // "sealed", and the one way through it.
        <div className="px-5 pt-4">
          <div className="@container relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-akosi-fg/10 bg-akosi-surface">
            <div aria-hidden="true" className="akosi-grain pointer-events-none absolute inset-0" />
            <div className="akosi-reveal relative w-[46%]">
              {/* The card as it arrives: its printed back, the obi wrapped
                  across it, the lock as its mark. The art is unsealed by
                  redeeming. */}
              <CardObject side="back" rotate={-4}>
                <ObiBand
                  title="sealed"
                  code={code}
                  status="tap to unlock"
                  tone="fg"
                  size="lg"
                  lead={
                    <span className="flex size-9 items-center justify-center rounded-full bg-akosi-accent text-white">
                      <LockIcon className="size-4" strokeWidth={2} aria-hidden="true" />
                    </span>
                  }
                  className="-inset-x-6 top-[60%] bottom-auto"
                />
              </CardObject>
            </div>
          </div>
          <p className="mt-4 text-center text-sm text-akosi-muted-fg">
            {release.trackCount} track{release.trackCount === 1 ? "" : "s"} on this card — yours to unlock.
          </p>

          <SerialPanel onUnlocked={handleUnlocked} />
        </div>
      ) : (
        <>
          {playback && nowPlayingTrack ? (
            <NowPlayingHero
              key={nowPlayingTrack.id}
              url={playback.url}
              mediaType={playback.mediaType}
              title={nowPlayingTrack.title}
              artistName={release.artist.name}
              artistId={release.artist.id}
              releaseId={release.id}
              coverUrl={nowPlayingTrack.coverUrl}
              justUnlocked={justUnlockedId === nowPlayingTrack.id}
              onPrev={() => prevIndex >= 0 && setNowPlayingId(tracks[prevIndex].id)}
              onNext={() => nextIndex >= 0 && setNowPlayingId(tracks[nextIndex].id)}
              hasPrev={prevIndex >= 0}
              hasNext={nextIndex >= 0}
              onError={() => {
                setPlayback(null);
                setPlaybackError("This track couldn't be played. Check your connection and try again.");
              }}
            />
          ) : (
            <div className="px-5 pt-4">
              {/* The release, banded: cover art with its obi laid across
                  it. The seal stamps "yours" on the now-playing hero, once
                  playback is real — not before. */}
              <div className="@container relative aspect-square w-full overflow-hidden rounded-2xl bg-linear-to-br from-akosi-accent/20 to-akosi-accent-2/20">
                {release.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={release.coverUrl}
                    alt=""
                    className={cn("size-full object-cover", !nowPlayingId && "opacity-60")}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-akosi-fg/40">
                    <MusicIcon className="size-16" strokeWidth={1} aria-hidden="true" />
                  </div>
                )}
                {!nowPlayingId ? (
                  <div className="absolute top-[7%] right-[6%] flex size-12 items-center justify-center rounded-full bg-akosi-bg/85 text-akosi-fg/80">
                    <KeyRoundIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                ) : null}
                <ObiBand
                  as="h1"
                  title={release.title}
                  code={code}
                  status={release.artistName}
                  tone={suiteFor(release.artist.id).tone}
                  size="lg"
                  lead={<Crest name={release.artist.name} artistId={release.artist.id} size={36} tone={suiteFor(release.artist.id).tone === "fg" ? "accent" : "fg"} label={false} />}
                  className="-inset-x-px bottom-[9%]"
                />
              </div>

              {!nowPlayingId ? (
                <SerialPanel onUnlocked={handleUnlocked} />
              ) : playbackError ? (
                <div role="alert" className="mt-6 flex flex-col items-center justify-center gap-1 px-6 text-center">
                  <p className="text-sm text-akosi-accent-2">{playbackError}</p>
                  <button
                    type="button"
                    onClick={() => setPlaybackAttempt((n) => n + 1)}
                    className="min-h-11 px-4 text-sm font-medium text-akosi-fg underline underline-offset-4"
                  >
                    Try again
                  </button>
                </div>
              ) : (
                <div className="mt-6 flex items-center justify-center" role="status">
                  <p className="text-sm text-akosi-muted-fg">Loading…</p>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 border-t-2 border-akosi-fg/10">
            <TapTracklist
              tracks={tracks}
              nowPlayingId={nowPlayingId}
              onSelect={(track) => setNowPlayingId(track.id)}
              onUnlocked={handleUnlocked}
            />
          </div>

          {nowPlayingTrack ? (
            <div className="border-t-2 border-akosi-fg/10">
              <TapInfoPanel
                artist={release.artist}
                lyrics={nowPlayingTrack.lyrics}
                releaseId={release.id}
                trackId={nowPlayingTrack.id}
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

// The serial form is a ke surface: a plain panel, legible input, one
// action. Shared by the sealed and the unsealed-but-not-chosen states.
function SerialPanel({ onUnlocked }: { onUnlocked: (track: api.RedeemedTrack) => Promise<void> }) {
  return (
    <div className="mt-6 rounded-xl border-2 border-akosi-fg/15 bg-akosi-surface p-5">
      <p className="font-display text-base font-semibold text-akosi-fg">Enter your card&apos;s serial</p>
      <p className="mt-1 text-sm text-akosi-muted-fg">
        Type the code printed on your physical card to unlock its track.
      </p>
      <div className="mt-4">
        <TrackCodeForm onUnlocked={onUnlocked} />
      </div>
    </div>
  );
}
