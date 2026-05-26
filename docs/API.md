# Reflect API

Base URL: `http://localhost:3001` (dev) or `https://api.your-domain.com` (prod)

Auth: `Authorization: Bearer <supabase_jwt>`

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness |
| POST | `/v1/sessions` | Create session |
| GET | `/v1/sessions` | List sessions |
| GET | `/v1/sessions/:id` | Get session + messages |
| POST | `/v1/sessions/:id/messages` | Send message (SSE stream) |
| POST | `/v1/sessions/:id/end` | End session |
| GET | `/v1/notes` | List notes |
| POST | `/v1/notes` | Create note |
| GET | `/v1/notes/clusters` | Note clusters |
| GET | `/v1/memory` | List memories |
| POST | `/v1/memory` | Create memory |
| POST | `/v1/memory/search` | Semantic search |
| POST | `/v1/voice/session` | Realtime ephemeral token |
| GET | `/v1/insights` | Dashboard insights |
| GET | `/v1/mood` | Mood timeline |

## SSE Events

- `chunk` — streaming text `{ text }`
- `emotion` — emotional analysis
- `memory_used` — `{ ids }`
- `safety_hold` — crisis intervention
- `done` — `{ messageId, content, halted }`
- `error` — `{ message }`
