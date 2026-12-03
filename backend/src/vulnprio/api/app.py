"""FastAPI application factory with secret-redacting logging and CORS controls."""

from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from vulnprio.api.v1.router import build_v1_router
from vulnprio.config import Settings, get_settings
from vulnprio.core.secrets import SecretRedactingFilter


def configure_logging(settings: Settings) -> SecretRedactingFilter:
    """Attach SecretRedactingFilter to root loggers so credentials never leak to logs."""
    redactor = SecretRedactingFilter(settings.known_secret_values())
    root_logger = logging.getLogger()
    root_logger.setLevel(getattr(logging, settings.log_level.upper(), logging.INFO))
    if not any(isinstance(f, SecretRedactingFilter) for f in root_logger.filters):
        root_logger.addFilter(redactor)
    return redactor


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the VulnPrio FastAPI application."""
    cfg = settings or get_settings()
    configure_logging(cfg)

    app = FastAPI(
        title="VulnPrio API",
        version="0.1.0",
        docs_url=f"{cfg.api_v1_prefix}/docs",
        openapi_url=f"{cfg.api_v1_prefix}/openapi.json",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    app.include_router(build_v1_router(), prefix=cfg.api_v1_prefix)
    return app
