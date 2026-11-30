// Thin client for apps/api's artist-auth/artist-releases/artist-tracks/
// artist-media routes. Deliberately separate from admin-api.ts — different
// cookie (akosi_artist_session vs akosi_admin_session), different 401
// redirect target, different error class — so the two can never be
// accidentally cross-wired.

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ArtistApiError extends Error {}

// Routes where a 401 is an expected, inline-handleable outcome (a bad
// password), not "the session died" — these must NOT trigger the global
// redirect-to-login side effect.
const NO_REDIRECT_PATHS = new Set(["/artist/login", "/artist/me", "/artist/setup/password"]);

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: init?.body ? { "Content-Type": "application/json", ...init?.headers } : init?.headers,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !NO_REDIRECT_PATHS.has(path)) {
      if (typeof window !== "undefined" && window.location.pathname !== "/artist/login") {
        window.location.href = "/artist/login";
      }
    }
    throw new ArtistApiError(body?.error ?? "Something went wrong.");
  }
  return body as T;
}

export type LoginStep = "PASSWORD_SETUP" | "DONE";

export function login(email: string, password: string) {
  return request<{ step: LoginStep }>("/artist/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function setupPassword(email: string, currentPassword: string, newPassword: string) {
  return request<{ step: LoginStep }>("/artist/setup/password", {
    method: "POST",
    body: JSON.stringify({ email, currentPassword, newPassword }),
  });
}

export function logout() {
  return request<{ ok: true }>("/artist/logout", { method: "POST" });
}

export type Me = { email: string; artistId: string; artistName: string; passwordSetAt: string | null };

export function me() {
  return request<Me>("/artist/me");
}

// --- Catalog (own releases/tracks only — scoped server-side) ---

export type MediaType = "AUDIO" | "VIDEO";

export type Track = {
  id: string;
  releaseId: string;
  title: string;
  trackNumber: number | null;
  durationSec: number | null;
  mediaType: MediaType;
  lyrics: string | null;
  coverImageKey: string | null;
  status: string;
  createdAt: string;
  deletedAt: string | null;
};

export type TrackSummary = {
  id: string;
  title: string;
  trackNumber: number | null;
  mediaType: MediaType;
  status: string;
  lyrics: string | null;
  coverImageKey: string | null;
  deletedAt: string | null;
  // Present on the single-release GET only.
  playCount?: number;
};

export type Release = {
  id: string;
  title: string;
  releasedAt: string | null;
  coverImageKey: string | null;
  createdAt: string;
  deletedAt: string | null;
};

export type ReleaseWithCoverUrl = Release & { coverUrl: string | null };
export type ReleaseWithTracks = ReleaseWithCoverUrl & { tracks: TrackSummary[] };
export type ReleaseSummary = Release & { coverUrl: string | null; trackCount: number };

export type CascadeCounts = { tracks?: number; cards: number };

export function listReleases(params: { archived?: boolean } = {}) {
  const qs = params.archived ? "?archived=true" : "";
  return request<ReleaseSummary[]>(`/artist/releases${qs}`);
}

export function createRelease(params: { title: string; releasedAt?: string }) {
  return request<Release>("/artist/releases", { method: "POST", body: JSON.stringify(params) });
}

export function getRelease(id: string) {
  return request<ReleaseWithTracks>(`/artist/releases/${encodeURIComponent(id)}`);
}

export function updateRelease(id: string, params: { title?: string; releasedAt?: string; coverImageKey?: string }) {
  return request<ReleaseWithCoverUrl>(`/artist/releases/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(params),
  });
}

export function archiveRelease(id: string) {
  return request<Release>(`/artist/releases/${encodeURIComponent(id)}/archive`, { method: "POST" });
}

export function restoreRelease(id: string) {
  return request<Release>(`/artist/releases/${encodeURIComponent(id)}/restore`, { method: "POST" });
}

export function getReleaseCascadeCounts(id: string) {
  return request<CascadeCounts>(`/artist/releases/${encodeURIComponent(id)}/cascade-counts`);
}

export function createTrack(
  releaseId: string,
  params: {
    title: string;
    mediaType: MediaType;
    rawStorageKey: string;
    trackNumber?: number;
    durationSec?: number;
    lyrics?: string;
    coverImageKey?: string;
  },
) {
  return request<Track>(`/artist/releases/${encodeURIComponent(releaseId)}/tracks`, {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export function updateTrack(
  id: string,
  params: { title?: string; trackNumber?: number; lyrics?: string; coverImageKey?: string },
) {
  return request<Track>(`/artist/tracks/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(params),
  });
}

export function archiveTrack(id: string) {
  return request<Track>(`/artist/tracks/${encodeURIComponent(id)}/archive`, { method: "POST" });
}

export function restoreTrack(id: string) {
  return request<Track>(`/artist/tracks/${encodeURIComponent(id)}/restore`, { method: "POST" });
}

export function getTrackCascadeCounts(id: string) {
  return request<{ cards: number }>(`/artist/tracks/${encodeURIComponent(id)}/cascade-counts`);
}

export type PlayResponse = {
  url: string;
  mediaType: MediaType;
  title: string;
  artistName: string;
  releaseTitle: string;
  coverUrl: string | null;
  lyrics: string | null;
};

export function getTrackPlayUrl(id: string) {
  return request<PlayResponse>(`/artist/tracks/${encodeURIComponent(id)}/play`);
}

// --- Insights (stats / cards / fans — all scoped server-side to "my artist") ---

export type PlaysByDay = { date: string; plays: number }[];

export type ArtistStats = {
  totalPlays: number;
  playsToday: number;
  playsByDay: PlaysByDay;
  releaseCount: number;
  trackCount: number;
  cardCount: number;
  cardsByStatus: { UNCLAIMED: number; CLAIMED: number; REVOKED: number };
  ownerCount: number;
};

export function getStats() {
  return request<ArtistStats>("/artist/stats");
}

// The display serial is derived from the card's internal id — no part
// of the uid (the unlock code) ever reaches the artist portal.
export type ArtistCard = {
  id: string;
  serial: string;
  status: "UNCLAIMED" | "CLAIMED" | "REVOKED";
  editionLabel: string | null;
  provisionedAt: string;
  trackTitle: string;
  releaseTitle: string;
  releaseId: string | null;
  playCount: number;
  claimed: boolean;
};

export function listCards() {
  return request<ArtistCard[]>("/artist/cards");
}

// ownerLabel is an opaque "Collector #N" pseudonym and sinceMonth is
// month-precision ("2026-11") — fan identity stays with the platform.
export type Fan = {
  ownerLabel: string;
  cardsOwned: number;
  totalPlays: number;
  sinceMonth: string;
};

export function listFans() {
  return request<Fan[]>("/artist/fans");
}

// --- Media uploads (presign then direct PUT, same pattern as admin-api.ts) ---

export type MediaUploadPurpose = "release-cover" | "track-cover" | "track-audio" | "track-video";

function presignMedia(purpose: MediaUploadPurpose, contentType: string) {
  return request<{ key: string; uploadUrl: string }>("/artist/media/presign", {
    method: "POST",
    body: JSON.stringify({ purpose, contentType }),
  });
}

export async function uploadMedia(purpose: MediaUploadPurpose, file: File): Promise<string> {
  const { key, uploadUrl } = await presignMedia(purpose, file.type);
  const res = await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
  if (!res.ok) {
    throw new ArtistApiError("Upload failed. Please try again.");
  }
  return key;
}
