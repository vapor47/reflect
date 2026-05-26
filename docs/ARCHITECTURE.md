# Reflect Architecture

## Overview

Reflect is a monorepo AI therapy companion with:

- **apps/web** — Next.js 15 frontend (Vercel)
- **apps/api** — Fastify API with SSE streaming (Railway)
- **apps/worker** — BullMQ background jobs (Railway)
- **packages/** — Shared AI, memory, safety, voice, db, events

## Data Flow

1. User authenticates via Supabase Auth (JWT)
2. Web app calls API with Bearer token
3. API runs multi-stage orchestration pipeline per message
4. Worker processes async jobs (embeddings, summaries, clustering)

## Memory Architecture

| Layer | Storage |
|-------|---------|
| Short-term | Last N messages in session |
| Working | `therapy_sessions.context_json` |
| Long-term | `memory_items` + pgvector embeddings |
| Episodic | `quick_notes`, `session_summaries` |

Retrieval uses vector search + salience + MMR diversity — never injects all memories.

## Safety

Hybrid keyword + LLM classifier runs before generation. Crisis paths halt normal response and surface 988 resources.

## Voice

OpenAI Realtime API via WebRTC. Ephemeral tokens minted server-side. Client handles VAD interruption via `response.cancel`.
