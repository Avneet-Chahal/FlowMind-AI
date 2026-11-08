-- ============================================================
-- FlowMind AI — Database Initialization
-- ============================================================
-- This script runs once when the PostgreSQL container is
-- first created. It sets up extensions and the schema.
-- ============================================================

-- Enable useful extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- The application schema will be managed by Spring Data JPA
-- (Hibernate ddl-auto: update). This file is for extensions
-- and any seed data needed before the application starts.

-- Log successful initialization
DO $$
BEGIN
  RAISE NOTICE 'FlowMind AI database initialized successfully.';
END
$$;

