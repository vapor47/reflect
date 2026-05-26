# Reflect

An emotionally intelligent AI reflective companion with text and voice conversation, layered memory, quick notes, and crisis safety.

## Stack

- **Frontend**: Next.js 15, Tailwind v4, Supabase Auth
- **API**: Fastify, SSE streaming, OpenAI orchestration
- **Worker**: BullMQ + Redis (embeddings, summaries, insights)
- **Database**: Supabase Postgres + pgvector

## Quick Start

```bash
pnpm install
cp .env.example .env
# Configure Supabase + OpenAI credentials

docker compose -f docker/docker-compose.yml up -d
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:3001

## Project Structure

```
reflect/
├── apps/web          # Next.js frontend
├── apps/api          # Fastify API
├── apps/worker       # Background jobs
├── packages/
│   ├── ai            # Orchestration pipeline
│   ├── memory        # RAG retrieval
│   ├── safety        # Crisis classifier
│   ├── voice         # Realtime API
│   ├── db            # Drizzle schema
│   └── shared        # Types & constants
├── supabase/         # SQL migrations + RLS
└── docs/             # Architecture & deployment
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Prompts](docs/PROMPTS.md)
- [Deployment](docs/DEPLOYMENT.md)

## Disclaimer

Reflect is not a licensed therapist or substitute for professional mental health care. If you are in crisis, please contact 988 (US) or your local emergency services.
