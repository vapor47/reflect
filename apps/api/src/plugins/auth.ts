import type { FastifyInstance, FastifyRequest } from "fastify";
import { extractBearerToken, verifySupabaseJwt } from "../lib/auth.js";

export async function authPlugin(
  app: FastifyInstance,
  opts: { jwtSecret: string }
) {
  app.decorateRequest("user", undefined);

  app.addHook("preHandler", async (request, reply) => {
    if (request.url.startsWith("/health")) return;
    if (request.method === "OPTIONS") return;

    const token = extractBearerToken(request);
    if (!token) {
      return reply.status(401).send({ error: "Unauthorized" });
    }

    try {
      request.user = await verifySupabaseJwt(token, opts.jwtSecret);
    } catch {
      return reply.status(401).send({ error: "Invalid token" });
    }
  });
}

export function getUserId(request: FastifyRequest): string {
  if (!request.user?.id) throw new Error("User not authenticated");
  return request.user.id;
}
