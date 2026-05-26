# Reflect Deployment

## Prerequisites

- Supabase project (Auth + Postgres with pgvector)
- OpenAI API key with Realtime access
- Railway account (API + worker)
- Vercel account (web)
- Redis instance

## 1. Supabase Setup

1. Create project at supabase.com
2. Run migrations from `supabase/migrations/`
3. Enable pgvector: `CREATE EXTENSION IF NOT EXISTS vector;`
4. Configure Auth email provider
5. Create Storage bucket `voice-notes` with user-scoped RLS
6. Copy: URL, anon key, service role key, JWT secret, database URL

## 2. Environment Variables

### apps/web (Vercel)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_API_URL=https://api.your-domain.com
NEXT_PUBLIC_APP_URL=https://app.your-domain.com
```

### apps/api (Railway)
```
DATABASE_URL=
REDIS_URL=
OPENAI_API_KEY=
SUPABASE_JWT_SECRET=
API_PORT=3001
```

### apps/worker (Railway)
```
DATABASE_URL=
REDIS_URL=
OPENAI_API_KEY=
```

## 3. Deploy

```bash
# Install
pnpm install

# Build all packages
pnpm build

# Deploy web to Vercel
cd apps/web && vercel --prod

# Deploy API and worker to Railway (configure services pointing to apps/api and apps/worker)
```

## 4. DNS

- `app.yourdomain.com` → Vercel
- `api.yourdomain.com` → Railway

## 5. Local Development

```bash
cp .env.example .env
# Fill in credentials

docker compose -f docker/docker-compose.yml up -d  # Redis

pnpm dev  # Runs all apps via Turborepo
```

## 6. Migrations

Apply Supabase SQL migrations in order, or use Drizzle:

```bash
pnpm db:push
```
