 
# FlowMind AI – An Enterprise Workflow Automation Platform

**FlowMind AI** is an AI-powered enterprise workflow automation platform designed to simplify business processes through intelligent workflow management, AI agents, and Retrieval-Augmented Generation (RAG).

The platform combines a modern web interface, a Spring Boot backend, and a Python-based AI service to help users create and manage workflows, interact with AI agents, process knowledge documents, and monitor workflow executions from a centralized dashboard.

---

## Key Features

### 1. Workflow Management
- Create, view, update, and manage workflows.
- Organize workflow steps and configurations.
- Validate workflow definitions before execution.
- Track workflow execution status and results.

### 2. AI Agents
- Create and manage AI agents.
- Support AI-powered task execution and agent orchestration.
- Integrate LLM capabilities through Google's Gemini models.
- Use LangChain and LangGraph for AI workflows and orchestration.

### 3. Knowledge Base and RAG
- Upload and process PDF and TXT documents.
- Generate embeddings and store document chunks in ChromaDB.
- Retrieve relevant information using semantic search.
- Generate context-aware responses grounded in uploaded documents.
- Maintain source attribution for retrieved information.

### 4. AI Playground
- Interact with AI through a dedicated interface.
- Ask questions and receive contextual AI-generated responses.
- Maintain conversation sessions and message history.

### 5. Execution Management
- Monitor workflow executions.
- View execution history, status, and output.
- Inspect execution results and node-level information.
- Manage execution preferences.

### 6. Dashboard and Analytics
- Centralized dashboard with workflow and execution insights.
- Activity tracking and performance metrics.
- Visual analytics and execution trends.

### 7. Authentication and Security
- JWT-based authentication.
- Secure password hashing using BCrypt.
- Role-based access control.
- Protected backend APIs and user-specific operations.

### 8. Additional Platform Features
- User profile and account settings.
- Integrations management.
- System monitoring.
- Administrative user management.

---

## System Architecture

FlowMind AI follows a modular architecture in which each service has a dedicated responsibility.

```mermaid
flowchart TD
    A[React Frontend] --> B[Spring Boot Backend]
    B --> C[(PostgreSQL)]
    B --> D[FastAPI AI Service]
    D --> E[LangChain / LangGraph]
    E --> F[ChromaDB]
    E --> G[Google Gemini]
    F --> E
    G --> E
    E --> D
    D --> B
    B --> A
```

### Architecture Components

| Component | Responsibility |
|---|---|
| React Frontend | User interface, workflow management, dashboards, and AI interaction |
| Spring Boot Backend | Authentication, authorization, business logic, REST APIs, and workflow execution |
| FastAPI AI Service | AI agent orchestration, document processing, RAG, and LLM communication |
| PostgreSQL | Persistent storage for users, workflows, executions, and structured application data |
| ChromaDB | Vector storage and semantic retrieval of document embeddings |
| Google Gemini | LLM-powered response generation |
| LangChain | LLM integration, prompts, and retrieval pipelines |
| LangGraph | Agent and multi-step AI workflow orchestration |

---

## Technology Stack

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS v4
- React Router
- Zustand
- Axios
- Framer Motion
- Recharts
- React Flow

### Backend
- Java
- Spring Boot
- Spring Security
- Spring Data JPA
- Maven
- JWT Authentication
- BCrypt
- REST APIs

### AI and Machine Learning
- Python
- FastAPI
- Pydantic
- LangChain
- LangGraph
- Google Gemini
- ChromaDB
- Retrieval-Augmented Generation (RAG)
- Vector Embeddings

### Database and Tools
- PostgreSQL
- Docker
- Docker Compose
- Postman
- Git
- GitHub

---

## Project Structure

```text
FlowMind-AI/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   └── types/
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   └── resources/
│   │   └── test/
│   ├── pom.xml
│   └── mvnw
│
├── ai-service/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   └── services/
│   ├── tests/
│   └── requirements.txt
│
├── docs/
│   └── API.md
│
├── .gitignore
├── .env.example
└── README.md
```

---

## Getting Started

Follow these instructions to run FlowMind AI locally.

### Prerequisites

Install the following:

- Node.js and npm
- Java Development Kit (JDK)
- Python 3.13
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Avneet-Chahal/FlowMind-AI.git
cd FlowMind-AI
```

### 2. Configure the Database

Create a PostgreSQL database named:

```sql
CREATE DATABASE flowmind;
```

Configure the database connection using the backend configuration and environment templates.

### 3. Configure Environment Variables

Check the `.env.example` files in the project directories.

Create the corresponding local `.env` files and configure the required credentials, including:

- Database connection details
- JWT configuration
- Google Gemini API key
- AI service configuration
- Frontend API configuration

Never commit actual API keys, passwords, or other secrets to GitHub.

### 4. Start the Backend

Open a terminal:

```bash
cd backend
./mvnw spring-boot:run
```

On Windows CMD:

```cmd
cd backend
mvnw.cmd spring-boot:run
```

The backend runs on:

`http://localhost:8080`

API context path: `/api`

### 5. Start the AI Service

Open another terminal:

```bash
cd ai-service
python -m pip install -r requirements.txt
python run.py
```

The AI service runs locally on port `8000`.

API documentation:

`http://localhost:8000/docs`

### 6. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at:

`http://localhost:5173`

Open the frontend URL in your browser to access FlowMind AI.

---

## API Documentation

The platform uses REST APIs to communicate between the frontend and backend.

The AI service exposes dedicated endpoints for AI-related operations.

- Backend API base path: `/api`
- AI service health endpoint: `/ai/health`
- AI service interactive documentation: `/docs`

Refer to [`docs/API.md`](docs/API.md) for additional API information.

---

## Deployment Architecture

The planned cloud deployment uses separate services for scalability and maintainability.

| Service | Deployment Platform |
|---|---|
| React Frontend | Vercel |
| Spring Boot Backend | Render |
| FastAPI AI Service | Render |
| PostgreSQL Database | Render PostgreSQL |

Each service is configured independently through production environment variables.

---

## Security

FlowMind AI incorporates several security mechanisms:

- JWT-based authentication.
- BCrypt password hashing.
- Role-based access control.
- Protected REST endpoints.
- Server-side validation.
- Environment-based secret management.

---

## Future Enhancements

- Advanced workflow scheduling and automation.
- Expanded AI agent capabilities.
- Additional third-party integrations.
- Enhanced workflow analytics and monitoring.
- Further optimization of AI retrieval and execution pipelines.

---

## Author

**Avneet Kaur**

Computer Science and Engineering – AI & Future Technologies

Chitkara University

Live Deploy : https://flow-mind-ai-omega.vercel.app/
---

## License

This project is currently maintained as an academic and development project. No open-source license has been specified.
