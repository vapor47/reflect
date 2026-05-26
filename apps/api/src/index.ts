import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { createDb } from "@reflect/db";
import { createRedisConnection, createQueue, QUEUE_NAMES } from "@reflect/events";
import { loadEnv } from "./env.js";
import { authPlugin } from "./plugins/auth.js";
import { getOpenAI } from "./lib/openai.js";
import { sessionRoutes } from "./routes/sessions.js";
import { noteRoutes } from "./routes/notes.js";
import { memoryRoutes } from "./routes/memory.js";
import { voiceRoutes } from "./routes/voice.js";
import { insightRoutes } from "./routes/insights.js";

const env = loadEnv();
const db = createDb(env.DATABASE_URL);
const openai = getOpenAI(env.OPENAI_API_KEY);

const redis = createRedisConnection(env.REDIS_URL);
const embedNoteQueue = createQueue(QUEUE_NAMES.embedNote, redis);
const embedMemoryQueue = createQueue(QUEUE_NAMES.embedMemory, redis);
const sessionSummaryQueue = createQueue(QUEUE_NAMES.sessionSummary, redis);

const app = Fastify({
  logger: true,
  requestIdHeader: "x-request-id",
});

await app.register(cors, {
  origin: [
    "http://localhost:3000",
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ],
  credentials: true,
});

await app.register(rateLimit, {
  max: 60,
  timeWindow: "1 minute",
});

app.get("/health", async () => ({ status: "ok", service: "reflect-api" }));

await app.register(async (scoped) => {
  await scoped.register(authPlugin, { jwtSecret: env.SUPABASE_JWT_SECRET });

  await sessionRoutes(scoped, {
    db,
    openai,
    sessionSummaryQueue,
  });
  await noteRoutes(scoped, { db, embedNoteQueue });
  await memoryRoutes(scoped, { db, openai, embedMemoryQueue });
  await voiceRoutes(scoped, { db, openai, openaiApiKey: env.OPENAI_API_KEY });
  await insightRoutes(scoped, { db });
});

const port = env.API_PORT;
app.listen({ port, host: "0.0.0.0" }, (err) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
  console.log(`Reflect API listening on http://localhost:${port}`);
});
