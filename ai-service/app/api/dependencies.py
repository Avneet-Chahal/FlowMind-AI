"""Shared API dependencies."""

from dataclasses import dataclass, field
from typing import Any

import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import get_settings

bearer_scheme = HTTPBearer(
    auto_error=False,
    scheme_name="BackendJWT",
    description="JWT returned by the Spring Boot /api/auth/login endpoint.",
)


@dataclass(frozen=True)
class AuthenticatedUserContext:
    profile: dict[str, Any]
    authorization: str = field(repr=False)


async def _authenticate(
    credentials: HTTPAuthorizationCredentials | None,
) -> AuthenticatedUserContext:
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials.strip()
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid bearer token is required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    profile_url = f"{get_settings().backend_service_url.rstrip('/')}/auth/me"
    authorization = f"Bearer {credentials.credentials}"
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(
                profile_url,
                headers={"Authorization": authorization},
            )
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service timed out",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is unavailable",
        ) from exc

    if response.status_code in (401, 403):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The bearer token is invalid or expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if response.status_code != status.HTTP_200_OK:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service returned an unexpected response",
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service returned invalid JSON",
        ) from exc

    profile = payload.get("data") if isinstance(payload, dict) else None
    if not isinstance(profile, dict) or not isinstance(profile.get("id"), str):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service returned an invalid user profile",
        )
    return AuthenticatedUserContext(profile=profile, authorization=authorization)


async def require_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, Any]:
    """Validate a backend-issued bearer token and return its user profile."""
    context = await _authenticate(credentials)
    return context.profile


async def require_current_user_context(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> AuthenticatedUserContext:
    """Validate a token and retain it only for authenticated downstream calls."""
    return await _authenticate(credentials)
