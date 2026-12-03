"""Version 1 API router registry."""

from __future__ import annotations

from fastapi import APIRouter

from vulnprio.api.deps import get_secrets_service
from vulnprio.modules.data_sources.admin_router import create_admin_providers_router


def build_v1_router() -> APIRouter:
    """Assemble v1 API endpoints."""
    router = APIRouter()

    @router.get("/health", tags=["system"])
    def health_check() -> dict[str, str]:
        return {"status": "ok"}

    router.include_router(create_admin_providers_router(get_secrets_service))
    return router
