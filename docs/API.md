# FlowMind AI — API Reference

This document will be expanded as endpoints are implemented.

## Services

### Backend API (port 8080, prefix `/api`)

| Method | Endpoint | Status | Description |
|--------|----------|--------|-------------|
| GET | `/api/health` | ✅ Phase 1 | Service health check |
| POST | `/api/auth/register` | 🔲 Phase 2 | User registration |
| POST | `/api/auth/login` | 🔲 Phase 2 | User login (returns JWT) |
| GET | `/api/auth/me` | 🔲 Phase 2 | Current user profile |
| GET | `/api/agents` | 🔲 Phase 3 | List agents |
| POST | `/api/agents` | 🔲 Phase 3 | Create agent |
| GET | `/api/agents/{id}` | 🔲 Phase 3 | Get agent details |
| PUT | `/api/agents/{id}` | 🔲 Phase 3 | Update agent |
| DELETE | `/api/agents/{id}` | 🔲 Phase 3 | Delete agent |
| GET | `/api/knowledge-bases` | 🔲 Phase 4 | List knowledge bases |
| POST | `/api/knowledge-bases` | 🔲 Phase 4 | Create knowledge base |
| POST | `/api/documents/upload` | 🔲 Phase 4 | Upload document |
| GET | `/api/workflows` | 🔲 Phase 5 | List workflows |
| POST | `/api/workflows` | 🔲 Phase 5 | Create workflow |
| POST | `/api/workflows/{id}/execute` | 🔲 Phase 6 | Execute workflow |

### AI Service (port 8000, prefix `/ai`)

| Method | Endpoint | Status | Description |
|--------|----------|--------|-------------|
| GET | `/ai/health` | ✅ Phase 1 | Service health check |
| POST | `/ai/chat/completions` | 🔲 Phase 3 | Chat with agent |
| POST | `/ai/rag/query` | 🔲 Phase 4 | RAG query |
| POST | `/ai/documents/process` | 🔲 Phase 4 | Process document |

## Response Envelope

All backend responses follow this format:

```json
{
  "data": { ... },
  "message": "Success",
  "success": true,
  "timestamp": "2026-11-08T12:00:00"
}
```

## Error Response

```json
{
  "status": 400,
  "message": "Validation failed",
  "timestamp": "2026-11-08T12:00:00",
  "errors": {
    "email": "must not be blank"
  }
}
```

