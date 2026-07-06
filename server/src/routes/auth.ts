import type { FastifyInstance, FastifyReply } from "fastify";
import { prisma } from "../lib/prisma.js";
import { hashPassword, verifyPassword } from "../lib/hash.js";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

const credentialsSchema = {
  body: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string", minLength: 8 },
    },
  },
};

interface Credentials {
  email: string;
  password: string;
}

async function startSession(reply: FastifyReply, userId: string) {
  const session = await prisma.session.create({
    data: { userId, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
  reply.setCookie("sid", session.id, {
    ...cookieOptions,
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export default async function authRoutes(server: FastifyInstance) {
  server.post<{ Body: Credentials }>(
    "/auth/signup",
    { schema: credentialsSchema },
    async (request, reply) => {
      const { email, password } = request.body;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return reply.code(409).send({ error: "Email already registered" });
      }

      const user = await prisma.user.create({
        data: { email, passwordHash: await hashPassword(password) },
      });
      await startSession(reply, user.id);
      return reply.code(201).send({ user: { id: user.id, email: user.email } });
    },
  );

  server.post<{ Body: Credentials }>(
    "/auth/login",
    { schema: credentialsSchema },
    async (request, reply) => {
      const { email, password } = request.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        return reply.code(401).send({ error: "Invalid email or password" });
      }

      await startSession(reply, user.id);
      return { user: { id: user.id, email: user.email } };
    },
  );

  server.post("/auth/logout", async (request, reply) => {
    const sid = request.cookies.sid;
    if (sid) {
      await prisma.session.deleteMany({ where: { id: sid } });
    }
    reply.clearCookie("sid", cookieOptions);
    return reply.code(204).send();
  });

  server.get("/auth/me", async (request, reply) => {
    const sid = request.cookies.sid;
    if (!sid) return { user: null };

    const session = await prisma.session.findUnique({
      where: { id: sid },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      reply.clearCookie("sid", cookieOptions);
      return { user: null };
    }

    return { user: { id: session.user.id, email: session.user.email } };
  });
}
