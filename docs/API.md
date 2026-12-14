# FlowMind AI — API Reference

## Service prefixes

| Service | Local base URL | OpenAPI |
|---|---|---|
| Spring Boot backend | `http://localhost:8080/api` | — |
| FastAPI AI service | `http://localhost:8000/ai` | `http://localhost:8000/ai/docs` |

The Vite development server proxies `/api` to the backend and `/ai` to the AI service.
Protected AI endpoints validate the caller's bearer token through the backend's
`GET /api/auth/me` endpoint. A valid backend JWT must be sent as
`Authorization: Bearer <JWT>`.

## Backend API

All responses use an envelope with `data`, `message`, `success`, and `timestamp`.
Auth registration and login are public; all other backend routes require a valid JWT.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Backend health check |
| `POST` | `/api/auth/register` | Register and return a JWT and user profile |
| `POST` | `/api/auth/login` | Authenticate and return a JWT and user profile |
| `GET` | `/api/auth/me` | Return the authenticated profile, including `createdAt` and `updatedAt` |
| `POST` | `/api/auth/change-password` | Change the authenticated user's password after verifying the current password |
| `POST` | `/api/auth/logout` | Clear the request security context; client discards the stateless JWT |
| `GET` | `/api/settings/preferences` | Read saved retry and execution-timeout preferences |
| `PUT` | `/api/settings/preferences` | Save retry and execution-timeout preferences |

Execution preferences are scoped to the authenticated user. Missing preferences default to
auto-retry enabled and a 60-second workflow deadline; supported deadline values are 30, 60,
120, and 300 seconds. Weekly email digests and incident alert delivery are not implemented.
| `GET` | `/api/dashboard/overview` | Dashboard count summary |
| `GET` | `/api/dashboard/workflows/recent` | Recent workflow activity |
| `GET` | `/api/dashboard/analytics` | Execution analytics |
| `GET` | `/api/dashboard/analytics/summary?range=7d` | Range-aware execution metrics and workflow rankings |
| `GET` | `/api/dashboard/activity` | Recent activity |
| `GET` | `/api/dashboard/incidents` | Authenticated user's persisted workflow and node failures |
| `POST` | `/api/workflows` | Create a workflow |
| `GET` | `/api/workflows` | List the caller's workflows |
| `GET` | `/api/workflows/{id}` | Get a caller-owned workflow |
| `PUT` | `/api/workflows/{id}` | Update a caller-owned workflow |
| `DELETE` | `/api/workflows/{id}` | Delete a caller-owned workflow |
| `PATCH` | `/api/workflows/{id}/status` | Change workflow status |

The analytics summary accepts `24h`, `7d`, `30d`, and `90d` (default `7d`) and aggregates
only the authenticated user's persisted workflow executions in that rolling range. It
returns hourly buckets for `24h`, daily buckets for the longer ranges, recorded trigger
counts, and the five workflows with the most executions.

Workflow responses use a safe DTO and return lower-case statuses: `draft`, `active`,
`inactive`, or `archived`. They do not serialize the related user entity.

## AI service

The health endpoint is public. Chat, agent, and RAG endpoints require a backend JWT.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/ai/health` | Service health and whether `GEMINI_API_KEY` is configured |
| `POST` | `/ai/chat/completions` | Single-turn Gemini chat completion |
| `POST` | `/ai/agents/execute` | LangGraph agent execution with optional retrieval tool |
| `POST` | `/ai/rag/documents` | Upload, extract, chunk, embed, and index a PDF or UTF-8 TXT file |
| `GET` | `/ai/rag/documents?knowledge_base_id={id}` | List indexed document names and chunk counts |
| `POST` | `/ai/rag/query` | Retrieve relevant chunks and produce a grounded answer |

### Upload a document

`POST /ai/rag/documents` accepts `multipart/form-data`:

| Field | Type | Notes |
|---|---|---|
| `knowledge_base_id` | string | 1–128 characters; letters, numbers, `.`, `_`, `:` and `-` |
| `file` | file | `.pdf` or UTF-8 `.txt`, up to 20 MiB |

The response contains the generated `document_id`, original filename, knowledge-base
ID, indexed chunk count, and indexing status. Scanned PDFs without extractable text and
encrypted PDFs are rejected.

### Query a knowledge base

`POST /ai/rag/query` JSON body:

```json
{
  "query": "What does the document say about solar energy?",
  "knowledge_base_id": "workspace",
  "top_k": 5,
  "include_sources": true
}
```

The response includes the answer and source references (document name, page when
available, chunk, and relevance score). If no relevant context is found, the service
returns an explicit abstention and an empty source list rather than asking Gemini to
answer from outside knowledge.

### Execute the LangGraph agent

`POST /ai/agents/execute` JSON body:

```json
{
  "message": "Summarize the indexed energy guidance.",
  "agent_id": "flowmind-agent",
  "session_id": "optional-session-id",
  "knowledge_base_id": "workspace",
  "history": []
}
```

When a knowledge-base ID is supplied, the graph exposes a user-scoped
`search_knowledge_base` tool. Its result includes the answer, citations, and a
`tools_executed` list. Conversation history is supplied by the caller and is not
persisted by the AI service.

### Storage and configuration

Set `GEMINI_API_KEY` in the ignored `ai-service/.env` file. The default models are
`gemini-2.5-flash` and `gemini-embedding-001`; they can be overridden with
`GEMINI_CHAT_MODEL` and `GEMINI_EMBEDDING_MODEL`. Chroma persists data under
`ai-service/data/chroma` by default. Collections are isolated by backend user ID and
knowledge-base ID.

Missing Gemini credentials return `503`; Gemini provider failures return `502`;
invalid/unsupported uploads return `422`; unauthenticated AI requests return `401`.
