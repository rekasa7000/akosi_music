import type { FastifyInstance } from "fastify";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import { Type } from "typebox";
import { prisma } from "@akosi/database";
import { requireAdminSession } from "../auth/session.js";
import {
  promoteRawUploadToMedia,
  keyMatchesPurpose,
  UploadNotFoundError,
  UploadTooLargeError,
  MEDIA_BUCKET,
  createPresignedPlaybackUrl,
} from "../storage.js";
import {
  archiveRelease,
  restoreRelease,
  deleteReleasePermanently,
  releaseCascadeCounts,
  NotFoundError,
  NotArchivedError,
} from "../catalog-lifecycle.js";

const Track = Type.Object({
  id: Type.String(),
  title: Type.String(),
  trackNumber: Type.Union([Type.Integer(), Type.Null()]),
  mediaType: Type.String(),
  status: Type.String(),
  lyrics: Type.Union([Type.String(), Type.Null()]),
  coverImageKey: Type.Union([Type.String(), Type.Null()]),
  cardCount: Type.Integer(),
  locked: Type.Boolean(),
  deletedAt: Type.Union([Type.String(), Type.Null()]),
});

const Release = Type.Object({
  id: Type.String(),
  artistId: Type.String(),
  title: Type.String(),
  releasedAt: Type.Union([Type.String(), Type.Null()]),
  coverImageKey: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
  deletedAt: Type.Union([Type.String(), Type.Null()]),
});

const CascadeCounts = Type.Object({ tracks: Type.Integer(), cards: Type.Integer() });

// Only the single-release GET/PATCH responses resolve a presigned
// cover URL — the list endpoint already has its own (ReleaseSummary
// below), and create/archive/restore responses aren't rendered
// anywhere that needs one, so they stay on the cheaper plain `Release`
// shape instead of paying for a presign call they'd never use.
const ReleaseWithCoverUrl = Type.Intersect([
  Release,
  Type.Object({ coverUrl: Type.Union([Type.String(), Type.Null()]) }),
]);

const ReleaseWithTracks = Type.Intersect([ReleaseWithCoverUrl, Type.Object({ tracks: Type.Array(Track) })]);

const ReleaseSummary = Type.Intersect([
  Release,
  Type.Object({
    artistName: Type.String(),
    coverUrl: Type.Union([Type.String(), Type.Null()]),
    trackCount: Type.Integer(),
  }),
]);

const ErrorResponse = Type.Object({ error: Type.String() });

async function resolveCoverUrl(key: string | null): Promise<string | null> {
  if (!key) return null;
  return createPresignedPlaybackUrl({ bucket: MEDIA_BUCKET, key });
}

function serializeRelease(release: {
  id: string;
  artistId: string;
  title: string;
  releasedAt: Date | null;
  coverImageKey: string | null;
  createdAt: Date;
  deletedAt: Date | null;
}) {
  return {
    id: release.id,
    artistId: release.artistId,
    title: release.title,
    releasedAt: release.releasedAt?.toISOString() ?? null,
    coverImageKey: release.coverImageKey,
    createdAt: release.createdAt.toISOString(),
    deletedAt: release.deletedAt?.toISOString() ?? null,
  };
}

export async function adminReleaseRoutes(app: FastifyInstance) {
  const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

  typedApp.post(
    "/admin/releases",
    {
      preHandler: requireAdminSession,
      schema: {
        body: Type.Object({
          artistId: Type.String(),
          title: Type.String({ minLength: 1, maxLength: 200 }),
          releasedAt: Type.Optional(Type.String({ format: "date-time" })),
        }),
        response: { 200: Release, 404: ErrorResponse },
      },
    },
    async (request, reply) => {
      const { artistId, title, releasedAt } = request.body;
      const artist = await prisma.artist.findUnique({ where: { id: artistId } });
      if (!artist) {
        return reply.code(404).send({ error: "Artist not found." });
      }
      const release = await prisma.release.create({
        data: { artistId, title, releasedAt: releasedAt ? new Date(releasedAt) : undefined },
      });
      return serializeRelease(release);
    },
  );

  typedApp.get(
    "/admin/releases",
    {
      preHandler: requireAdminSession,
      schema: {
        querystring: Type.Object({ archived: Type.Optional(Type.Boolean()) }),
        response: { 200: Type.Array(ReleaseSummary) },
      },
    },
    async (request) => {
      const { archived = false } = request.query;
      const releases = await prisma.release.findMany({
        where: { deletedAt: archived ? { not: null } : null },
        orderBy: { createdAt: "desc" },
        include: { artist: true, _count: { select: { tracks: true } } },
      });
      return Promise.all(
        releases.map(async (release) => ({
          ...serializeRelease(release),
          artistName: release.artist.name,
          coverUrl: await resolveCoverUrl(release.coverImageKey),
          trackCount: release._count.tracks,
        })),
      );
    },
  );

  typedApp.get(
    "/admin/releases/:id",
    {
      preHandler: requireAdminSession,
      schema: {
        params: Type.Object({ id: Type.String() }),
        response: { 200: ReleaseWithTracks, 404: ErrorResponse },
      },
    },
    async (request, reply) => {
      const release = await prisma.release.findUnique({
        where: { id: request.params.id },
        include: {
          tracks: { include: { cards: true }, orderBy: { trackNumber: "asc" } },
        },
      });
      if (!release) {
        return reply.code(404).send({ error: "Release not found." });
      }
      return {
        ...serializeRelease(release),
        coverUrl: await resolveCoverUrl(release.coverImageKey),
        tracks: release.tracks.map((track) => ({
          id: track.id,
          title: track.title,
          trackNumber: track.trackNumber,
          mediaType: track.mediaType,
          status: track.status,
          lyrics: track.lyrics,
          coverImageKey: track.coverImageKey,
          // Active (redeemable) card count, not the same as "locked":
          // a track with only revoked cards stays locked but shows 0
          // here, signaling "needs a new card," not "is public."
          cardCount: track.cards.filter((c) => c.status !== "REVOKED").length,
          locked: track.cards.length > 0,
          deletedAt: track.deletedAt?.toISOString() ?? null,
        })),
      };
    },
  );

  typedApp.patch(
    "/admin/releases/:id",
    {
      preHandler: requireAdminSession,
      schema: {
        params: Type.Object({ id: Type.String() }),
        body: Type.Object({
          title: Type.Optional(Type.String({ minLength: 1, maxLength: 200 })),
          releasedAt: Type.Optional(Type.String({ format: "date-time" })),
          coverImageKey: Type.Optional(Type.String()),
        }),
        response: { 200: ReleaseWithCoverUrl, 400: ErrorResponse, 404: ErrorResponse },
      },
    },
    async (request, reply) => {
      const existing = await prisma.release.findUnique({ where: { id: request.params.id } });
      if (!existing) {
        return reply.code(404).send({ error: "Release not found." });
      }

      const { title, releasedAt, coverImageKey } = request.body;
      const data: Parameters<typeof prisma.release.update>[0]["data"] = {};

      if (title !== undefined) data.title = title;
      if (releasedAt !== undefined) data.releasedAt = new Date(releasedAt);

      if (coverImageKey !== undefined) {
        if (!keyMatchesPurpose(coverImageKey, "release-cover")) {
          return reply.code(400).send({ error: "coverImageKey doesn't look like a presigned release-cover upload." });
        }
        try {
          await promoteRawUploadToMedia(coverImageKey, "release-cover");
        } catch (err) {
          if (err instanceof UploadNotFoundError || err instanceof UploadTooLargeError) {
            return reply.code(400).send({ error: err.message });
          }
          throw err;
        }
        data.coverImageKey = coverImageKey;
      }

      const release = await prisma.release.update({ where: { id: existing.id }, data });
      return { ...serializeRelease(release), coverUrl: await resolveCoverUrl(release.coverImageKey) };
    },
  );

  typedApp.post(
    "/admin/releases/:id/archive",
    {
      preHandler: requireAdminSession,
      schema: {
        params: Type.Object({ id: Type.String() }),
        response: { 200: Release, 404: ErrorResponse },
      },
    },
    async (request, reply) => {
      try {
        return serializeRelease(await archiveRelease(request.params.id));
      } catch (err) {
        if (err instanceof NotFoundError) return reply.code(404).send({ error: err.message });
        throw err;
      }
    },
  );

  typedApp.post(
    "/admin/releases/:id/restore",
    {
      preHandler: requireAdminSession,
      schema: {
        params: Type.Object({ id: Type.String() }),
        response: { 200: Release, 404: ErrorResponse },
      },
    },
    async (request, reply) => {
      try {
        return serializeRelease(await restoreRelease(request.params.id));
      } catch (err) {
        if (err instanceof NotFoundError) return reply.code(404).send({ error: err.message });
        throw err;
      }
    },
  );

  typedApp.get(
    "/admin/releases/:id/cascade-counts",
    {
      preHandler: requireAdminSession,
      schema: {
        params: Type.Object({ id: Type.String() }),
        response: { 200: CascadeCounts },
      },
    },
    async (request) => releaseCascadeCounts(request.params.id),
  );

  typedApp.delete(
    "/admin/releases/:id",
    {
      preHandler: requireAdminSession,
      schema: {
        params: Type.Object({ id: Type.String() }),
        response: { 200: Type.Object({ ok: Type.Literal(true) }), 404: ErrorResponse, 409: ErrorResponse },
      },
    },
    async (request, reply) => {
      try {
        await deleteReleasePermanently(request.params.id);
        return { ok: true as const };
      } catch (err) {
        if (err instanceof NotFoundError) return reply.code(404).send({ error: err.message });
        if (err instanceof NotArchivedError) return reply.code(409).send({ error: err.message });
        throw err;
      }
    },
  );
}
