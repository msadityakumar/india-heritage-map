import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import monumentRoutes from "./routes/monuments.js";
import authRoutes from "./routes/auth.js";
import statusRoutes from "./routes/statuses.js";

const server = Fastify({ logger: true });

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",")
  : ["http://localhost:5173"];

await server.register(cors, { origin: allowedOrigins, credentials: true });
await server.register(cookie);
await server.register(monumentRoutes, { prefix: "/api" });
await server.register(authRoutes, { prefix: "/api" });
await server.register(statusRoutes, { prefix: "/api" });
await server.listen({
  port: Number(process.env.PORT ?? 3000),
  host: process.env.PORT ? "0.0.0.0" : "127.0.0.1",
});
