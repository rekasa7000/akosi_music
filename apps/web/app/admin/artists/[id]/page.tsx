"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeftIcon,
  CreditCardIcon,
  DiscIcon,
  Loader2Icon,
  LockIcon,
  Music2Icon,
  PauseIcon,
  PlayIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as api from "@/lib/admin-api";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CoverUploader } from "@/components/admin/catalog/cover-uploader";
import { TrackPlayer } from "@/components/admin/track-player";
import { LifecycleMenu } from "@/components/admin/catalog/lifecycle-actions";
import { StatusStamp, type StampTone } from "@/components/dash/status-stamp";
import { Crest, ReleaseTile, RunTile, catalogCode, suiteFor } from "@/components/kazari";
import { HeroStatRow, HeroStatTile } from "@/components/dash/hero-stat-tile";
import { SWEEPS } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";

function LinkField({
  id,
  label,
  defaultValue,
  onSave,
}: {
  id: string;
  label: string;
  defaultValue: string | null;
  onSave: (value: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        ref={ref}
        type="url"
        defaultValue={defaultValue ?? ""}
        placeholder="https://…"
        onBlur={() => onSave(ref.current?.value.trim() ?? "")}
        className="text-sm"
      />
    </div>
  );
}

const ACCOUNT_STATUS_LABEL: Record<api.ArtistAccountStatus, string> = {
  NONE: "Not invited",
  PENDING: "Invite pending",
  ACTIVE: "Active",
};

// Same stamp language as card and track status: solid = done,
// dashed = waiting, muted = nothing yet.
const ACCOUNT_STATUS_TONE: Record<api.ArtistAccountStatus, StampTone> = {
  NONE: "muted",
  PENDING: "accent-2",
  ACTIVE: "accent",
};

// One backend action (POST /admin/artists/:id/invite) covers invite,
// resend, and portal-password-reset — this panel just picks the label
// based on the artist's current accountStatus.
function PortalAccessPanel({
  artist,
  onInvited,
}: {
  artist: api.ArtistDetail;
  onInvited: (patch: { accountStatus: api.ArtistAccountStatus; accountEmail: string }) => void;
}) {
  const [email, setEmail] = useState(artist.accountEmail ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const actionLabel =
    artist.accountStatus === "NONE"
      ? "Send invite"
      : artist.accountStatus === "PENDING"
        ? "Resend invite"
        : "Reset portal password";

  async function handleInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setError(null);
    setSent(false);
    setBusy(true);
    try {
      await api.inviteArtist(artist.id, trimmed);
      onInvited({
        accountStatus: artist.accountStatus === "NONE" ? "PENDING" : artist.accountStatus,
        accountEmail: trimmed,
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof api.AdminApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-base font-semibold">Portal access</p>
        <StatusStamp tone={ACCOUNT_STATUS_TONE[artist.accountStatus]} rotate={false}>
          {ACCOUNT_STATUS_LABEL[artist.accountStatus]}
        </StatusStamp>
      </div>
      <form onSubmit={handleInvite} className="space-y-2">
        <Label htmlFor="artist-portal-email" className="sr-only">
          Artist email
        </Label>
        <Input
          id="artist-portal-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="artist@email.com"
          className="text-sm"
        />
        {error ? <p className="text-xs text-akosi-accent-2">{error}</p> : null}
        {sent && !error ? <p className="text-xs text-akosi-muted-fg">Invite sent.</p> : null}
        <Button
          type="submit"
          disabled={busy}
          className="w-full bg-akosi-accent! text-white! hover:bg-akosi-accent-2! disabled:opacity-60"
        >
          {busy ? "Sending…" : actionLabel}
        </Button>
      </form>
    </div>
  );
}

export default function ArtistDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [artist, setArtist] = useState<api.ArtistDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const bioRef = useRef<HTMLTextAreaElement>(null);
  const [bioDirty, setBioDirty] = useState(false);
  const [playing, setPlaying] = useState<api.PlayResponse & { trackId: string }>();
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);

  // This artist's card runs (track + edition), for the cards tile and the
  // runs strip — filtered from the same summary the Cards page uses.
  const [runs, setRuns] = useState<api.CardRun[] | null>(null);

  useEffect(() => {
    api.getArtist(params.id).then(setArtist).catch(() => setNotFound(true));
    api.listCardRuns().then((all) => setRuns(all.filter((r) => r.artistId === params.id)));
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

  // The artist's most-played track sets the scale for every track's
  // play-share bar, so the bars compare across releases.
  const maxPlays = Math.max(1, ...(artist?.releases.flatMap((r) => r.tracks.map((t) => t.playCount)) ?? [0]));

  function patchArtist(params: Parameters<typeof api.updateArtist>[1]) {
    if (!artist) return;
    api.updateArtist(artist.id, params).then((updated) => setArtist({ ...artist, ...updated }));
  }

  async function saveBio() {
    if (!artist) return;
    const bio = bioRef.current?.value.trim() ?? "";
    if (bio === (artist.bio ?? "")) {
      setBioDirty(false);
      return;
    }
    patchArtist({ bio });
    setBioDirty(false);
  }

  return (
    <AdminShell>
      {notFound ? (
        <p className="p-8 text-sm text-akosi-muted-fg">Artist not found.</p>
      ) : !artist ? (
        <p className="p-8 text-sm text-akosi-muted-fg">Loading…</p>
      ) : (
        <div className="px-4 py-6 sm:px-8 sm:py-10">
          <div className="mb-6 flex items-center justify-between">
            <Link
              href="/admin/artists"
              className="inline-flex items-center gap-1.5 text-sm text-akosi-muted-fg transition-colors hover:text-akosi-fg"
            >
              <ArrowLeftIcon className="size-3.5" />
              Back to artists
            </Link>
            <LifecycleMenu
              deletedAt={artist.deletedAt}
              itemLabel="artist"
              getCascadeCounts={() => api.getArtistCascadeCounts(artist.id)}
              onArchive={async () => {
                // Archiving cascades to this artist's releases/tracks
                // (and revokes their cards) — refetch rather than
                // merge so the nested lists reflect that too.
                await api.archiveArtist(artist.id);
                setArtist(await api.getArtist(artist.id));
              }}
              onRestore={async () => {
                await api.restoreArtist(artist.id);
                setArtist(await api.getArtist(artist.id));
              }}
              onDeletePermanently={async () => {
                await api.deleteArtistPermanently(artist.id);
                router.push("/admin/artists");
              }}
            />
          </div>

          {artist.deletedAt ? (
            <p className="mb-6 rounded-xl border border-akosi-accent-2/30 bg-akosi-accent-2/10 px-4 py-2.5 text-sm text-akosi-accent-2">
              This artist is archived — hidden from fans until restored.
            </p>
          ) : null}

          {/* The banner: the artist's own image, or — until there is one —
              their suite's sweep with the name cropped in outline. */}
          <CoverUploader
            purpose="artist-cover"
            aspect="strip"
            uploadMedia={api.uploadMedia}
            currentUrl={artist.coverImageUrl}
            overlay={
              artist.coverImageUrl ? null : (
                <div className="absolute inset-0" style={{ background: SWEEPS[suiteFor(artist.id).sweep] }}>
                  <div className="akosi-foil-grain absolute inset-0" />
                  <div className="absolute inset-0 bg-linear-to-r from-black/45 via-black/10 to-transparent" />
                  <span className="absolute right-[-0.04em] bottom-[-0.28em] font-display text-[clamp(4rem,14vw,10rem)] leading-none font-bold tracking-tight whitespace-nowrap text-transparent lowercase [-webkit-text-stroke:1.5px_rgba(255,255,255,0.35)]">
                    {artist.name}
                  </span>
                  <span className="absolute top-3 right-4 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-medium text-white/85">
                    Add a banner
                  </span>
                </div>
              )
            }
            onUploaded={async (coverImageKey) => {
              const updated = await api.updateArtist(artist.id, { coverImageKey });
              setArtist({ ...artist, ...updated });
            }}
          />

          <div className="relative z-10 -mt-12 w-28 rounded-full ring-4 ring-akosi-bg">
            <CoverUploader
              purpose="artist-profile"
              shape="circle"
              size="xs"
              uploadMedia={api.uploadMedia}
              currentUrl={artist.profileImageUrl}
              // No photo yet: the artist's crest holds the avatar slot.
              overlay={
                artist.profileImageUrl ? null : (
                  <Crest name={artist.name} artistId={artist.id} size={104} label={false} className="m-1" />
                )
              }
              onUploaded={async (profileImageKey) => {
                const updated = await api.updateArtist(artist.id, { profileImageKey });
                setArtist({ ...artist, ...updated });
              }}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_20rem]">
            <div className="min-w-0">
              <div className="flex items-center gap-4">
                <div className="min-w-0">
                  <h1 className="font-display text-[clamp(2.25rem,6vw,3.5rem)] leading-[0.95] font-bold tracking-tight break-words lowercase">
                    {artist.name}
                  </h1>
                  <p className="mt-1 font-mono text-xs tracking-wider text-akosi-muted-fg">{artist.slug}</p>
                </div>
              </div>


              <div className="mt-6">
                <HeroStatRow>
                  <HeroStatTile label="Plays" value={artist.totalPlays} icon={PlayIcon} sweep="ember" tilt={-1} />
                  <HeroStatTile label="Releases" value={artist.releaseCount} icon={DiscIcon} sweep="plum" delay={60} />
                  <HeroStatTile label="Tracks" value={artist.trackCount} icon={Music2Icon} sweep="flare" delay={120} />
                  <HeroStatTile
                    label="Cards pressed"
                    value={runs ? runs.reduce((n, r) => n + r.count, 0) : 0}
                    icon={CreditCardIcon}
                    sweep="plum"
                    tilt={1}
                    delay={180}
                    // The screen's single highlight: how many have owners.
                    highlight={Boolean(runs && runs.some((r) => r.claimedCount > 0))}
                    highlightNote={runs ? `${runs.reduce((n, r) => n + r.claimedCount, 0)} claimed` : undefined}
                  />
                </HeroStatRow>
              </div>
              <div className="mt-6 space-y-1.5">
                <Label htmlFor="artist-bio">Bio</Label>
                <Textarea
                  id="artist-bio"
                  ref={bioRef}
                  defaultValue={artist.bio ?? ""}
                  onChange={() => setBioDirty(true)}
                  onBlur={saveBio}
                  placeholder="Tell fans about this artist…"
                  rows={4}
                />
                {bioDirty ? <p className="text-xs text-akosi-muted-fg">Click away to save</p> : null}
              </div>
              {artist.releases.length > 0 ? (
                <section className="mt-10" aria-labelledby="artist-suite">
                  <h2 id="artist-suite" className="font-display text-2xl font-bold tracking-tight lowercase">
                    releases
                  </h2>
                  {/* The suite: every release in this artist's one print style. */}
                  <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(9rem,11rem))] sm:gap-5">
                    {artist.releases.map((release) => (
                      <ReleaseTile
                        key={release.id}
                        release={{
                          ...release,
                          artistId: artist.id,
                          artistName: artist.name,
                          trackCount: release.tracks.length,
                        }}
                        href={`/admin/releases/${release.id}`}
                        showArtist={false}
                      />
                    ))}
                  </div>
                </section>
              ) : null}
              {runs && runs.length > 0 ? (
                <section className="mt-10" aria-labelledby="artist-runs">
                  <h2 id="artist-runs" className="font-display text-2xl font-bold tracking-tight lowercase">
                    card runs
                  </h2>
                  <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(9rem,11rem))] sm:gap-5">
                    {runs.map((run) => (
                      <RunTile key={`${run.trackId}:${run.editionLabel ?? ""}`} run={run} />
                    ))}
                  </div>
                </section>
              ) : null}
              <section className="mt-10 space-y-8" aria-labelledby="artist-tracks">
                <h2 id="artist-tracks" className="font-display text-2xl font-bold tracking-tight lowercase">
                  tracks
                </h2>
                {artist.releases.length === 0 ? (
                  <p className="text-sm text-akosi-muted-fg">No releases yet.</p>
                ) : (
                  artist.releases.map((release) => (
                    <section key={release.id}>
                      <div className="mb-3 flex items-center gap-2">
                        <Link
                          href={`/admin/releases/${release.id}`}
                          className={cn(
                            "inline-block font-display text-lg font-medium hover:underline",
                            release.deletedAt && "text-akosi-muted-fg",
                          )}
                        >
                          {release.title}
                        </Link>
                        <span className="font-mono text-xs tracking-wider text-akosi-muted-fg">
                          {catalogCode(release.id)}
                        </span>
                        {release.deletedAt ? (
                          <StatusStamp tone="accent-2" rotate={false}>
                            Archived
                          </StatusStamp>
                        ) : null}
                      </div>
                      {release.tracks.length === 0 ? (
                        <p className="text-sm text-akosi-muted-fg">No tracks yet.</p>
                      ) : (
                        <div className="overflow-hidden rounded-xl border-2 border-akosi-fg/15 bg-akosi-surface">
                          {release.tracks.map((track, i) => {
                            const isPlaying = playing?.trackId === track.id;
                            const isLoading = loadingTrackId === track.id;
                            return (
                              <div
                                key={track.id}
                                className={cn(
                                  "flex items-center gap-4 px-5 py-3",
                                  i !== 0 && "border-t-2 border-akosi-fg/10",
                                  track.deletedAt && "opacity-60",
                                )}
                              >
                                <button
                                  type="button"
                                  onClick={() => handlePlay(track)}
                                  disabled={isLoading}
                                  aria-label={isPlaying ? `Stop ${track.title}` : `Play ${track.title}`}
                                  className={cn(
                                    "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors",
                                    isPlaying
                                      ? "bg-akosi-accent text-white"
                                      : "bg-akosi-accent/10 text-akosi-accent-2 hover:bg-akosi-accent/20",
                                  )}
                                >
                                  {isLoading ? (
                                    <Loader2Icon className="size-3.5 animate-spin" />
                                  ) : isPlaying ? (
                                    <PauseIcon className="size-3.5" />
                                  ) : (
                                    <PlayIcon className="size-3.5" />
                                  )}
                                </button>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-medium">{track.title}</p>
                              <div aria-hidden="true" className="mt-1.5 h-1 w-full max-w-64 overflow-hidden rounded-full bg-akosi-fg/10">
                                <div
                                  className="h-full rounded-full bg-akosi-chart-1"
                                  style={{ width: `${(track.playCount / maxPlays) * 100}%` }}
                                />
                              </div>
                                  {track.deletedAt || track.locked ? (
                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs text-akosi-muted-fg">
                                      {track.deletedAt ? <span className="text-akosi-accent-2">Archived</span> : null}
                                      {track.locked ? (
                                        <span className="inline-flex items-center gap-1">
                                          <LockIcon className="size-3" />
                                          {track.cardCount} card{track.cardCount === 1 ? "" : "s"}
                                        </span>
                                      ) : null}
                                    </div>
                                  ) : null}
                                </div>
                                <span className="shrink-0 text-sm tabular-nums text-akosi-muted-fg">
                                  {track.playCount} play{track.playCount === 1 ? "" : "s"}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  ))
                )}
              </section>
            </div>

            <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
              <PortalAccessPanel
                artist={artist}
                onInvited={(patch) => setArtist({ ...artist, ...patch })}
              />
              <div className="space-y-4 rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface p-5">
                <p className="font-display text-base font-semibold">Links</p>
                <LinkField
                  id="artist-website"
                  label="Website"
                  defaultValue={artist.websiteUrl}
                  onSave={(websiteUrl) => patchArtist({ websiteUrl: websiteUrl || null })}
                />
                <LinkField
                  id="artist-instagram"
                  label="Instagram"
                  defaultValue={artist.instagramUrl}
                  onSave={(instagramUrl) => patchArtist({ instagramUrl: instagramUrl || null })}
                />
                <LinkField
                  id="artist-twitter"
                  label="Twitter / X"
                  defaultValue={artist.twitterUrl}
                  onSave={(twitterUrl) => patchArtist({ twitterUrl: twitterUrl || null })}
                />
                <LinkField
                  id="artist-facebook"
                  label="Facebook"
                  defaultValue={artist.facebookUrl}
                  onSave={(facebookUrl) => patchArtist({ facebookUrl: facebookUrl || null })}
                />
                <LinkField
                  id="artist-spotify"
                  label="Spotify"
                  defaultValue={artist.spotifyUrl}
                  onSave={(spotifyUrl) => patchArtist({ spotifyUrl: spotifyUrl || null })}
                />
              </div>
            </div>
          </div>


        </div>
      )}
      {playing ? (
        <TrackPlayer key={playing.trackId} playback={playing} onClose={() => setPlaying(undefined)} />
      ) : null}
    </AdminShell>
  );
}
