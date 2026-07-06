import type { FastifyInstance } from "fastify";
import type { MonumentStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../plugins/auth.js";

const statusSchema = {
  body: {
    type: "object",
    required: ["status"],
    properties: {
      status: { type: "string", enum: ["VISITED", "WANT_TO_VISIT"] },
    },
  },
};

export default async function statusRoutes(server: FastifyInstance) {
  server.get("/me/statuses", { preHandler: requireAuth }, async (request) => {
    return prisma.userMonumentStatus.findMany({
      where: { userId: request.user!.id },
      select: { monumentId: true, status: true },
    });
  });

  server.put<{ Params: { id: string }; Body: { status: MonumentStatus } }>(
    "/monuments/:id/status",
    { schema: statusSchema, preHandler: requireAuth },
    async (request, reply) => {
      const monument = await prisma.monument.findUnique({
        where: { id: request.params.id },
      });
      if (!monument) return reply.code(404).send({ error: "Monument not found" });

      const row = await prisma.userMonumentStatus.upsert({
        where: {
          userId_monumentId: { userId: request.user!.id, monumentId: monument.id },
        },
        update: { status: request.body.status },
        create: {
          userId: request.user!.id,
          monumentId: monument.id,
          status: request.body.status,
        },
      });
      return { monumentId: row.monumentId, status: row.status };
    },
  );

  server.delete<{ Params: { id: string } }>(
    "/monuments/:id/status",
    { preHandler: requireAuth },
    async (request, reply) => {
      await prisma.userMonumentStatus.deleteMany({
        where: { userId: request.user!.id, monumentId: request.params.id },
      });
      return reply.code(204).send();
    },
  );
}
