"use client";

import { useState } from "react";
import Link from "next/link";
import type { PublicArtistInfo } from "@/lib/public-api";
import { AkosiWordmark } from "@/components/admin/wordmark";
import { Crest } from "@/components/kazari";
import { cn } from "@/lib/utils";

function SocialPill({ href, label }: { href: string | null; label: string }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center text-sm font-medium text-akosi-accent-2 transition-colors hover:text-akosi-accent"
    >
      {label}
    </a>
  );
}

export function TapInfoPanel({
  artist,
  lyrics,
  releaseId,
  trackId,
}: {
  artist: PublicArtistInfo;
  lyrics: string | null;
  releaseId: string;
  trackId: string;
}) {
  const [tab, setTab] = useState<"artist" | "lyrics">("artist");
  const feedbackQuery = `?releaseId=${encodeURIComponent(releaseId)}&trackId=${encodeURIComponent(trackId)}`;

  return (
    <div className="px-5 py-6">
      <div className="inline-flex rounded-full border-2 border-akosi-fg/15 bg-akosi-surface p-1">
        {(["artist", "lyrics"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "min-h-11 rounded-full px-5 py-2 text-sm font-medium transition-colors",
              tab === t ? "bg-akosi-accent text-white" : "text-akosi-muted-fg hover:text-akosi-fg",
            )}
          >
            {t === "artist" ? "Artist" : "Lyrics"}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "artist" ? (
          <div>
            <h2 className="mb-4 font-display text-xl font-bold tracking-tight text-akosi-fg lowercase">
              About the Artist
            </h2>
            <div className="flex gap-4">
              {/* The artist's photo when there is one, their crest stamped
                  on its corner; the crest alone stands in otherwise. */}
              <div className="relative size-20 shrink-0">
                {artist.profileImageUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={artist.profileImageUrl} alt="" className="size-full rounded-xl object-cover" />
                    <Crest
                      name={artist.name}
                      artistId={artist.id}
                      size={28}
                      label={false}
                      className="absolute -right-2 -bottom-2 ring-2 ring-akosi-bg"
                    />
                  </>
                ) : (
                  <Crest name={artist.name} artistId={artist.id} size={80} label={false} />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm text-akosi-muted-fg">ako si</p>
                <p className="truncate font-display text-xl font-bold text-akosi-accent-2">{artist.name}</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  <SocialPill href={artist.facebookUrl} label="Facebook" />
                  <SocialPill href={artist.instagramUrl} label="Instagram" />
                  <SocialPill href={artist.spotifyUrl} label="Spotify" />
                </div>
              </div>
            </div>
            {artist.bio ? (
              <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-akosi-muted-fg">{artist.bio}</p>
            ) : null}

            <div className="mt-8 rounded-xl bg-akosi-surface p-5">
              <AkosiWordmark />
              <p className="mt-3 text-sm font-semibold text-akosi-fg">About akosimusic.ph</p>
              <p className="mt-1.5 text-sm leading-relaxed text-akosi-muted-fg">
                akosimusic.ph is a physical music distribution company that invests on the rise of the
                creative industries in the market, merging with technology. It is a brand that circulates
                music through tangible collectible items that engage with its customers.
              </p>
              <Link
                href="/"
                className="mt-4 inline-flex min-h-11 items-center rounded-full bg-akosi-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-akosi-accent-2"
              >
                Learn More
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {lyrics ? (
              <p className="text-base leading-relaxed whitespace-pre-wrap text-akosi-fg">{lyrics}</p>
            ) : (
              <p className="text-sm text-akosi-muted-fg">No lyrics added for this track yet.</p>
            )}
          </div>
        )}
      </div>

      <div className="mt-8 rounded-xl border-2 border-akosi-fg/10 p-5">
        <p className="font-display text-lg font-bold text-akosi-fg">Your feedback matters to us!</p>
        <p className="mt-1 text-sm text-akosi-muted-fg">Report any issues or share us your thoughts.</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link
            href={`/report${feedbackQuery}`}
            target="_blank"
            className="inline-flex min-h-11 items-center rounded-full border-2 border-akosi-fg/20 px-4 py-2 text-sm font-medium text-akosi-fg transition-colors hover:border-akosi-accent-2/40 hover:text-akosi-accent-2"
          >
            Error Form
          </Link>
          <Link
            href={`/feedback${feedbackQuery}`}
            target="_blank"
            className="inline-flex min-h-11 items-center rounded-full border-2 border-akosi-fg/20 px-4 py-2 text-sm font-medium text-akosi-fg transition-colors hover:border-akosi-accent-2/40 hover:text-akosi-accent-2"
          >
            Feedback Form
          </Link>
        </div>
      </div>

      <div className="mt-6 pb-4">
        <p className="font-display text-lg font-bold text-akosi-fg">Connect with us!</p>
        <p className="mt-1 text-sm text-akosi-muted-fg">Keep in touch and stay updated.</p>
        <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-akosi-muted-fg [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
          <a href="#" className="hover:text-akosi-accent-2">
            Facebook
          </a>
          <a href="#" className="hover:text-akosi-accent-2">
            Instagram
          </a>
          <a href="mailto:akosimusic8@gmail.com" className="hover:text-akosi-accent-2">
            akosimusic8@gmail.com
          </a>
        </div>
      </div>
    </div>
  );
}
