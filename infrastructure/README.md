# FlowMind AI — Infrastructure

This directory contains deployment and infrastructure configuration.

## Contents

```
infrastructure/
├── docker/           # Service-specific Dockerfiles (Phase 5+)
├── nginx/            # Reverse proxy config (production)
├── scripts/          # Utility scripts
└── README.md
```

## Architecture

In production, services are deployed behind an Nginx reverse proxy:

```
Client → Nginx → ┬→ Frontend (static, port 3000)
                  ├→ Backend  (Spring Boot, port 8080)
                  └→ AI Service (FastAPI, port 8000)
```

Docker images and Kubernetes manifests will be added in later phases.

