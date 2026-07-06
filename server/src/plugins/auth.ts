import type { FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "../lib/prisma.js";

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const sid = request.cookies.sid;
  if (!sid) return reply.code(401).send({ error: "Not authenticated" });

  const session = await prisma.session.findUnique({
    where: { id: sid },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) {
    return reply.code(401).send({ error: "Session expired" });
  }

  request.user = session.user;
}
