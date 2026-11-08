# FlowMind AI — Database

## Overview

FlowMind AI uses **PostgreSQL 16** as its primary relational database.

## Directory Structure

```
database/
├── init/              # Initialization scripts (run on first container start)
│   └── 01-init.sql    # Extensions, seed data
├── migrations/        # Future: versioned migration scripts
└── README.md
```

## Development Setup

The database runs as a Docker container via the root `docker-compose.yml`:

```bash
docker compose up -d postgres
```

Default credentials (override via `.env`):
- **Host:** localhost:5432
- **Database:** flowmind
- **User:** flowmind
- **Password:** flowmind

## pgAdmin (Optional)

```bash
docker compose --profile tools up -d pgadmin
```

Access at http://localhost:5050.

## Schema Management

Schema is managed by Spring Data JPA (Hibernate) with `ddl-auto: update`.
For production, we will migrate to Flyway or Liquibase for versioned migrations.

