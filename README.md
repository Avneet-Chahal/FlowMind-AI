# FlowMind AI

**Enterprise AI Workflow Orchestration Platform**

FlowMind AI enables organizations to create intelligent AI agents, build automated workflows, manage knowledge bases with RAG capabilities, and monitor execution — all through a premium, modern interface.

---

## 🏗️ Architecture

| Service | Technology | Port | Description |
|---------|-----------|------|-------------|
| **Frontend** | React + TypeScript + Vite | 3000 | Dashboard, workflow builder, playground |
| **Backend** | Java Spring Boot | 8080 | REST API, auth, business logic |
| **AI Service** | Python FastAPI + LangChain | 8000 | LLM orchestration, RAG, embeddings |
| **Database** | PostgreSQL 16 | 5432 | Persistent data storage |

```
┌─────────────────────────────────────────────────┐
│                   Frontend                       │
│          React + TypeScript + Vite               │
│              (port 3000)                         │
└────────────┬──────────────────┬──────────────────┘
             │ /api             │ /ai
             ▼                  ▼
┌────────────────────┐  ┌─────────────────────────┐
│     Backend        │  │     AI Service          │
│  Spring Boot       │  │  FastAPI + LangChain    │
│   (port 8080)      │◄─┤   (port 8000)           │
└────────┬───────────┘  └─────────────────────────┘
         │
         ▼
┌────────────────────┐
│    PostgreSQL      │
│   (port 5432)      │
└────────────────────┘
```

## 📁 Project Structure

```
Workflow Platform/
├── frontend/           # React + TypeScript + Vite
├── backend/            # Java Spring Boot
├── ai-service/         # Python FastAPI + LangChain
├── database/           # SQL init scripts, migrations
├── infrastructure/     # Docker, nginx, scripts
├── docs/               # Architecture & API docs
├── docker-compose.yml  # Development infrastructure
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and npm
- **Java** 17 (Temurin/OpenJDK)
- **Python** 3.11+
- **Docker** and Docker Compose
- **PostgreSQL** 16 (via Docker)

### 1. Clone and Setup

```bash
# Copy environment files
cp .env.example .env
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
cp ai-service/.env.example ai-service/.env
```

### 2. Start Database

```bash
docker compose up -d postgres
```

### 3. Start Backend

```bash
cd backend
./mvnw spring-boot:run
```

### 4. Start AI Service

```bash
cd ai-service
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python run.py
```

### 5. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

### Service URLs

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080/api |
| AI Service Docs | http://localhost:8000/ai/docs |

## 📋 Development Phases

| Phase | Scope | Status |
|-------|-------|--------|
| **Phase 1** | Project architecture, scaffolding, design system | ✅ Complete |
| **Phase 2** | Authentication, dashboard layout, sidebar navigation | 🔲 Pending |
| **Phase 3** | Agent management CRUD + AI playground | 🔲 Pending |
| **Phase 4** | Knowledge base, document upload, RAG pipeline | 🔲 Pending |
| **Phase 5** | Visual workflow builder with React Flow | 🔲 Pending |
| **Phase 6** | Workflow execution engine + monitoring | 🔲 Pending |
| **Phase 7** | Polish, testing, deployment, documentation | 🔲 Pending |

## 📄 License

Proprietary — All rights reserved.

