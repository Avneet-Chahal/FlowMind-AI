# FlowMind AI — System Architecture

## 1. Overview

FlowMind AI follows a **microservices-inspired** architecture with three primary services communicating over HTTP/REST. Each service has a single responsibility and can be developed, tested, and deployed independently.

```
┌────────────────────────────────────────────────────────────────────┐
│                          Client Browser                            │
└───────────────────┬──────────────────────┬─────────────────────────┘
                    │                      │
              HTTP /api/*            HTTP /ai/*
                    │                      │
                    ▼                      ▼
    ┌───────────────────────┐  ┌──────────────────────────┐
    │   Backend Service     │  │    AI Service             │
    │   (Spring Boot)       │  │    (FastAPI)              │
    │                       │  │                           │
    │ • Authentication      │  │ • LLM Orchestration      │
    │ • User Management     │◄─┤ • RAG Pipeline           │
    │ • Agent CRUD          │  │ • Document Processing    │
    │ • Workflow CRUD       │  │ • Chat Completions       │
    │ • Knowledge Base Mgmt │  │ • Embeddings             │
    │ • Execution Logs      │  │ • Agent Execution        │
    │ • Business Logic      │  │ • Workflow Steps         │
    └──────────┬────────────┘  └──────────────────────────┘
               │
               ▼
    ┌───────────────────────┐
    │    PostgreSQL 16      │
    │                       │
    │ • Users, Roles        │
    │ • Agents              │
    │ • Workflows           │
    │ • Knowledge Bases     │
    │ • Documents           │
    │ • Execution Logs      │
    │ • Chat Sessions       │
    └───────────────────────┘
```

## 2. Service Responsibilities

### 2.1 Frontend (React + TypeScript + Vite)

**Port:** 3000

The frontend is a single-page application (SPA) that provides the entire user interface.

| Module | Responsibility |
|--------|---------------|
| Auth | Login, registration, JWT token management |
| Dashboard | Overview metrics, recent activity, quick actions |
| Agents | Create, configure, test AI agents |
| Workflows | Visual workflow builder (React Flow), workflow management |
| Knowledge Base | Document upload, knowledge base management |
| Playground | Conversational AI testing interface |
| Monitoring | Execution logs, performance metrics, error tracking |

**Key Design Decisions:**
- State managed via **Zustand** (lightweight, no boilerplate)
- API calls via **Axios** with interceptors for JWT
- Routing via **React Router v6**
- Animations via **Framer Motion** (declarative, performant)
- Workflow canvas via **React Flow** (industry-standard)
- Dev proxy routes `/api/*` → backend:8080 and `/ai/*` → ai-service:8000

### 2.2 Backend (Spring Boot + Java 17)

**Port:** 8080  
**Context Path:** `/api`

The backend is the central authority for business logic, authentication, and data persistence.

| Layer | Responsibility |
|-------|---------------|
| Controller | REST endpoints, request validation, response formatting |
| Service | Business logic, orchestration, transaction management |
| Repository | Data access (Spring Data JPA) |
| Security | JWT generation/validation, role-based access control |
| Config | CORS, security filters, application settings |
| Exception | Centralized error handling with structured responses |

**Key Design Decisions:**
- **JWT** for stateless authentication (no server-side sessions)
- **BCrypt** for password hashing
- **Spring Data JPA** with Hibernate for ORM
- **Validation** via Jakarta Bean Validation annotations
- Structured error responses with `ApiError` record
- Environment-based configuration (no hardcoded secrets)

### 2.3 AI Service (FastAPI + Python)

**Port:** 8000  
**Prefix:** `/ai`

The AI service handles all LLM interactions, document processing, and RAG operations.

| Module | Responsibility |
|--------|---------------|
| Chat | Conversational completions via LangChain |
| RAG | Document retrieval, context injection, answer generation |
| Agents | Agent prompt execution, multi-step reasoning |
| Workflows | AI-powered workflow step execution |
| Document Processing | PDF/DOCX parsing, chunking, embedding |

**Key Design Decisions:**
- **LangChain** for LLM abstraction (swap providers without code changes)
- **FastAPI** for async performance and automatic OpenAPI docs
- **Pydantic** for strict request/response validation
- Vector store abstraction (Chroma for dev, Pinecone/Weaviate for prod)
- Stateless design — session state stored in backend's PostgreSQL

### 2.4 Database (PostgreSQL 16)

**Port:** 5432

PostgreSQL is the single source of truth for all structured data.

**Key Tables (planned):**
- `users` — authentication, profiles, roles
- `agents` — AI agent configurations
- `workflows` — workflow definitions (nodes, edges as JSONB)
- `workflow_executions` — execution history and status
- `knowledge_bases` — knowledge base metadata
- `documents` — uploaded document metadata
- `chat_sessions` — conversation history
- `execution_logs` — detailed step-by-step logs

## 3. Communication Patterns

### 3.1 Frontend → Backend

```
Frontend  ──HTTP/REST──►  Backend (/api/*)
          ◄──JSON────────
```

- All requests include `Authorization: Bearer <JWT>` header
- Responses follow `ApiResponse<T>` envelope format
- Pagination via query params (`?page=0&size=20`)

### 3.2 Frontend → AI Service

```
Frontend  ──HTTP/REST──►  AI Service (/ai/*)
          ◄──JSON────────
```

- Proxied through Vite dev server in development
- Chat responses may use Server-Sent Events (SSE) for streaming
- File uploads use `multipart/form-data`

### 3.3 Backend → AI Service

```
Backend  ──HTTP/REST──►  AI Service
         ◄──JSON────────
```

- Backend calls AI service for workflow step execution
- Uses `RestTemplate` or `WebClient` with configurable base URL
- Retry logic for transient failures

### 3.4 Backend → Database

```
Backend  ──JDBC/JPA──►  PostgreSQL
         ◄──────────
```

- Connection pool managed by HikariCP (Spring Boot default)
- Schema managed by Hibernate DDL auto-update (dev) / Flyway (prod)

## 4. Security Architecture

```
┌──────────┐     ┌──────────────┐     ┌─────────────┐
│  Client  │────►│  POST /auth  │────►│  Generate   │
│          │     │  /login      │     │  JWT Token  │
│          │◄────│              │◄────│             │
└──────────┘     └──────────────┘     └─────────────┘
     │
     │ Authorization: Bearer <token>
     ▼
┌──────────────────┐     ┌─────────────┐
│  JWT Filter      │────►│  Validate   │
│  (Spring Sec.)   │     │  Token      │
│                  │◄────│             │
└──────────────────┘     └─────────────┘
     │
     ▼ Authenticated request
┌──────────────────┐
│  Controller      │
└──────────────────┘
```

- Passwords hashed with BCrypt (cost factor 10)
- JWT signed with HMAC-SHA256 (256-bit secret)
- Token expiry: 24 hours (configurable)
- Refresh token mechanism planned for Phase 2
- Role-based access: `admin`, `member`, `viewer`

## 5. Data Flow Examples

### 5.1 RAG Query

```
1. User types question in Playground
2. Frontend POST /ai/rag/query { query, knowledge_base_id }
3. AI Service:
   a. Embeds the query using embedding model
   b. Searches vector store for similar chunks
   c. Builds context from top-k results
   d. Sends prompt + context to LLM
   e. Returns answer + source references
4. Frontend displays answer with source citations
```

### 5.2 Workflow Execution

```
1. User clicks "Run" on a workflow
2. Frontend POST /api/workflows/{id}/execute
3. Backend:
   a. Creates WorkflowExecution record (status: running)
   b. Resolves node execution order (topological sort)
   c. For each node:
      - If AI node: calls AI Service
      - If logic node: executes internally
      - Logs each step
   d. Updates execution status (completed/failed)
4. Frontend polls or receives SSE updates
5. Monitoring page shows real-time logs
```

## 6. Environment Configuration

All secrets and environment-specific values are loaded from environment variables. Each service has its own `.env.example` documenting required variables.

| Variable | Service | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | Backend | PostgreSQL connection string |
| `JWT_SECRET` | Backend | Token signing key |
| `OPENAI_API_KEY` | AI Service | LLM provider credentials |
| `VITE_API_BASE_URL` | Frontend | Backend API base URL |
| `VITE_AI_SERVICE_URL` | Frontend | AI service base URL |

