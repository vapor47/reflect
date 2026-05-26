import { createDb } from "@reflect/db";
import {
  createRedisConnection,
  createWorker,
  QUEUE_NAMES,
} from "@reflect/events";
import OpenAI from "openai";
import { embedNoteJob } from "./jobs/embed-note.js";
import { embedMemoryJob } from "./jobs/embed-memory.js";
import { sessionSummaryJob } from "./jobs/session-summary.js";
import { clusterNotesJob } from "./jobs/cluster-notes.js";
import { computeInsightsJob } from "./jobs/compute-insights.js";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:54322/postgres";
const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? "";

const db = createDb(DATABASE_URL);
const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
const redis = createRedisConnection(REDIS_URL);

createWorker(
  QUEUE_NAMES.embedNote,
  redis,
  async (job) => {
    await embedNoteJob(db, openai, job.data as { noteId: string; userId: string; transcribe?: boolean });
  }
);

createWorker(
  QUEUE_NAMES.embedMemory,
  redis,
  async (job) => {
    await embedMemoryJob(db, openai, job.data as { memoryId: string; userId: string });
  }
);

createWorker(
  QUEUE_NAMES.sessionSummary,
  redis,
  async (job) => {
    await sessionSummaryJob(db, openai, job.data as { sessionId: string; userId: string });
  }
);

createWorker(
  QUEUE_NAMES.clusterNotes,
  redis,
  async (job) => {
    await clusterNotesJob(db, openai, job.data as { userId: string });
  }
);

createWorker(
  QUEUE_NAMES.computeInsights,
  redis,
  async (job) => {
    await computeInsightsJob(db, openai, job.data as { userId: string });
  }
);

console.log("Reflect worker started, listening on queues:", Object.values(QUEUE_NAMES));
