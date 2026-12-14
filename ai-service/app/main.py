"""FlowMind AI Service — Application Entry Point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.api.routes import agents, chat, health, rag

import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Startup and shutdown lifecycle."""
    settings = get_settings()
    logger.info(
        "Starting %s v%s", settings.app_name, settings.app_version
    )
    # Startup tasks (DB connections, model loading, etc.) go here
    yield
    # Shutdown tasks go here
    logger.info("Shutting down %s", settings.app_name)


def create_app() -> FastAPI:
    """Application factory."""
    settings = get_settings()

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Authenticated AI endpoints for FlowMind. RAG supports PDF/TXT document "
            "indexing and grounded question answering. The LangGraph agent can search "
            "user-scoped knowledge, analyze documents, and read the authenticated user's "
            "workflows. Configure GEMINI_API_KEY before using Gemini-powered routes."
        ),
        docs_url="/ai/docs",
        redoc_url="/ai/redoc",
        openapi_url="/ai/openapi.json",
        lifespan=lifespan,
    )

    # CORS
    application.add_middleware(
        CORSMiddleware,
        allow_origins=[
            origin.strip()
            for origin in settings.cors_allowed_origins.split(",")
            if origin.strip()
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Routes
    application.include_router(health.router, prefix="/ai")
    application.include_router(chat.router, prefix="/ai")
    application.include_router(rag.router, prefix="/ai")
    application.include_router(agents.router, prefix="/ai")

    return application


app = create_app()
