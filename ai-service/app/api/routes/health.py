"""Health check routes."""

from fastapi import APIRouter
from app.core.config import get_settings
from app.models.schemas import StatusResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=StatusResponse)
async def health_check():
    """Return service health status."""
    settings = get_settings()
    return StatusResponse(
        status="running",
        service=settings.app_name,
        version=settings.app_version,
    )
