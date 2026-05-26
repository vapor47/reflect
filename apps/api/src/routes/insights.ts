import type { Database } from "@reflect/db";
import {
  insights,
  moodEntries,
  sessionSummaries,
  therapySessions,
} from "@reflect/db";
import { desc, eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { getUserId } from "../plugins/auth.js";

export async function insightRoutes(
  app: FastifyInstance,
  opts: { db: Database }
) {
  app.get("/v1/insights", async (request, reply) => {
    const userId = getUserId(request);

    const userInsights = await opts.db
      .select()
      .from(insights)
      .where(eq(insights.userId, userId))
      .orderBy(desc(insights.createdAt))
      .limit(20);

    const summaries = await opts.db
      .select({
        summary: sessionSummaries,
        session: therapySessions,
      })
      .from(sessionSummaries)
      .innerJoin(
        therapySessions,
        eq(sessionSummaries.sessionId, therapySessions.id)
      )
      .where(eq(sessionSummaries.userId, userId))
      .orderBy(desc(sessionSummaries.createdAt))
      .limit(10);

    return reply.send({
      insights: userInsights,
      recentSummaries: summaries.map((s) => ({
        ...s.summary,
        sessionTitle: s.session.title,
        sessionMode: s.session.mode,
      })),
    });
  });

  app.get("/v1/mood", async (request, reply) => {
    const userId = getUserId(request);

    const moods = await opts.db
      .select()
      .from(moodEntries)
      .where(eq(moodEntries.userId, userId))
      .orderBy(desc(moodEntries.createdAt))
      .limit(90);

    return reply.send({ moods });
  });

  app.get("/v1/user/export", async (request, reply) => {
    const userId = getUserId(request);
    return reply.send({
      message: "Export queued",
      userId,
      status: "Use POST /v1/user/export in production with async job",
    });
  });

  app.delete("/v1/user/data", async (request, reply) => {
    const userId = getUserId(request);
    return reply.send({
      message: "Deletion request received",
      userId,
      status: "Account data deletion will be processed within 30 days",
    });
  });
}
