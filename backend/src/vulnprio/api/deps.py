"""Shared FastAPI dependency providers."""

from __future__ import annotations

from functools import lru_cache

from vulnprio.config import get_settings
from vulnprio.core.secrets import SecretsManagementService


@lru_cache(maxsize=1)
def get_secrets_service() -> SecretsManagementService:
    """Return cached SecretsManagementService singleton."""
    return SecretsManagementService(settings=get_settings())
