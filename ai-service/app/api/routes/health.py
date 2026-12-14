"""Health check routes."""

from fastapi import APIRouter
from app.core.config import get_settings
from app.models.schemas import StatusResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=StatusResponse,
    summary="Check AI service health",
    description=(
        "Returns service status and whether Gemini is configured. This endpoint does "
        "not make a billable Gemini API request."
    ),
)
async def health_check() -> StatusResponse:
    """Return service health status."""
    settings = get_settings()
    return StatusResponse(
        status="running",
        service=settings.app_name,
        version=settings.app_version,
        gemini_configured=settings.gemini_configured,
    )
