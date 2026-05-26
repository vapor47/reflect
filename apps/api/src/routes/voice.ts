import type { Database } from "@reflect/db";
import { profiles, therapySessions } from "@reflect/db";
import { buildRealtimeConfig, createEphemeralToken } from "@reflect/voice";
import { retrieveRelevantMemories } from "@reflect/memory";
import { and, eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import OpenAI from "openai";
import { z } from "zod";
import { getUserId } from "../plugins/auth.js";

const voiceSessionSchema = z.object({
  sessionId: z.string().uuid().optional(),
});

export async function voiceRoutes(
  app: FastifyInstance,
  opts: { db: Database; openai: OpenAI; openaiApiKey: string }
) {
  app.post("/v1/voice/session", async (request, reply) => {
    const userId = getUserId(request);
    const body = voiceSessionSchema.parse(request.body ?? {});

    const [profile] = await opts.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, userId))
      .limit(1);

    let sessionSummary: string | undefined;
    if (body.sessionId) {
      const [session] = await opts.db
        .select()
        .from(therapySessions)
        .where(
          and(
            eq(therapySessions.id, body.sessionId),
            eq(therapySessions.userId, userId)
          )
        )
        .limit(1);
      sessionSummary = session?.contextJson?.summary;
    }

    const memories = await retrieveRelevantMemories(opts.db, opts.openai, {
      userId,
      query: "recent emotional themes and concerns",
    });

    const config = buildRealtimeConfig({
      voice: profile?.voicePreference ?? "marin",
      sessionSummary,
      memories: memories.map((m) => ({ content: m.content })),
    });

    try {
      const token = await createEphemeralToken(opts.openaiApiKey, config);
      return reply.send({
        clientSecret: token.client_secret.value,
        expiresAt: token.client_secret.expires_at,
        config,
      });
    } catch (err) {
      return reply.status(500).send({
        error: err instanceof Error ? err.message : "Voice session failed",
      });
    }
  });
}
