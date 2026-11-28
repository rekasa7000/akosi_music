import type { FastifyInstance } from "fastify";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import { Type } from "typebox";
import { prisma } from "@akosi/database";
import { requireAdminSession } from "../auth/session.js";

const FeedbackType = Type.Union([Type.Literal("ERROR"), Type.Literal("FEEDBACK")]);

const Feedback = Type.Object({
  id: Type.String(),
  type: FeedbackType,
  message: Type.String(),
  rating: Type.Union([Type.Integer(), Type.Null()]),
  contactEmail: Type.Union([Type.String(), Type.Null()]),
  // Best-effort labels — releaseId/trackId aren't a hard relation (see
  // schema.prisma), so the referenced row may since have been deleted.
  releaseTitle: Type.Union([Type.String(), Type.Null()]),
  trackTitle: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
  resolvedAt: Type.Union([Type.String(), Type.Null()]),
});

const ErrorResponse = Type.Object({ error: Type.String() });

async function serializeFeedback(
  rows: {
    id: string;
    type: string;
    message: string;
    rating: number | null;
    contactEmail: string | null;
    releaseId: string | null;
    trackId: string | null;
    createdAt: Date;
    resolvedAt: Date | null;
  }[],
) {
  const releaseIds = [...new Set(rows.map((r) => r.releaseId).filter((id): id is string => id != null))];
  const trackIds = [...new Set(rows.map((r) => r.trackId).filter((id): id is string => id != null))];

  const [releases, tracks] = await Promise.all([
    releaseIds.length
      ? prisma.release.findMany({ where: { id: { in: releaseIds } }, select: { id: true, title: true } })
      : [],
    trackIds.length
      ? prisma.track.findMany({ where: { id: { in: trackIds } }, select: { id: true, title: true } })
      : [],
  ]);
  const releaseTitleById = new Map(releases.map((r) => [r.id, r.title]));
  const trackTitleById = new Map(tracks.map((t) => [t.id, t.title]));

  return rows.map((row) => ({
    id: row.id,
    type: row.type as "ERROR" | "FEEDBACK",
    message: row.message,
    rating: row.rating,
    contactEmail: row.contactEmail,
    releaseTitle: row.releaseId ? releaseTitleById.get(row.releaseId) ?? null : null,
    trackTitle: row.trackId ? trackTitleById.get(row.trackId) ?? null : null,
    createdAt: row.createdAt.toISOString(),
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
  }));
}

export async function adminFeedbackRoutes(app: FastifyInstance) {
  const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

  typedApp.get(
    "/admin/feedback",
    {
      preHandler: requireAdminSession,
      schema: {
        querystring: Type.Object({
          type: Type.Optional(FeedbackType),
          resolved: Type.Optional(Type.Boolean()),
        }),
        response: { 200: Type.Array(Feedback) },
      },
    },
    async (request) => {
      const { type, resolved } = request.query;
      const rows = await prisma.feedbackSubmission.findMany({
        where: {
          ...(type ? { type } : {}),
          ...(resolved !== undefined ? { resolvedAt: resolved ? { not: null } : null } : {}),
        },
        orderBy: { createdAt: "desc" },
      });
      return serializeFeedback(rows);
    },
  );

  typedApp.patch(
    "/admin/feedback/:id",
    {
      preHandler: requireAdminSession,
      schema: {
        params: Type.Object({ id: Type.String() }),
        body: Type.Object({ resolved: Type.Boolean() }),
        response: { 200: Feedback, 404: ErrorResponse },
      },
    },
    async (request, reply) => {
      const existing = await prisma.feedbackSubmission.findUnique({ where: { id: request.params.id } });
      if (!existing) {
        return reply.code(404).send({ error: "Feedback submission not found." });
      }
      const row = await prisma.feedbackSubmission.update({
        where: { id: existing.id },
        data: { resolvedAt: request.body.resolved ? new Date() : null },
      });
      return (await serializeFeedback([row]))[0];
    },
  );

  typedApp.delete(
    "/admin/feedback/:id",
    {
      preHandler: requireAdminSession,
      schema: {
        params: Type.Object({ id: Type.String() }),
        response: { 200: Type.Object({ ok: Type.Literal(true) }), 404: ErrorResponse },
      },
    },
    async (request, reply) => {
      const existing = await prisma.feedbackSubmission.findUnique({ where: { id: request.params.id } });
      if (!existing) {
        return reply.code(404).send({ error: "Feedback submission not found." });
      }
      await prisma.feedbackSubmission.delete({ where: { id: existing.id } });
      return { ok: true as const };
    },
  );
}
