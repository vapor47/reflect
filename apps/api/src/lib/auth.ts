import { createSecretKey } from "crypto";
import type { FastifyRequest } from "fastify";
import { jwtVerify } from "jose";

export interface AuthUser {
  id: string;
  email?: string;
}

declare module "fastify" {
  interface FastifyRequest {
    user?: AuthUser;
  }
}

export async function verifySupabaseJwt(
  token: string,
  secret: string
): Promise<AuthUser> {
  const key = createSecretKey(Buffer.from(secret));
  const { payload } = await jwtVerify(token, key, {
    algorithms: ["HS256"],
  });

  const sub = payload.sub;
  if (!sub) throw new Error("Invalid token: missing sub");

  return {
    id: sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
  };
}

export function extractBearerToken(
  request: FastifyRequest
): string | null {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice(7);
}
