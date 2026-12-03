"""Pydantic DTOs for admin provider & credential management (never expose raw secrets)."""

from __future__ import annotations

from pydantic import BaseModel, Field


class ProviderStatusResponse(BaseModel):
    """Secret-safe view of a threat-intel or AI provider."""

    provider_id: str
    display_name: str
    category: str
    auth_requirement: str
    requires_credential: bool
    env_var: str | None
    credential_source: str
    status: str
    masked_preview: str | None
    key_version: int
    timeout_seconds: float
    rate_limit_requests: int
    rate_limit_window_seconds: int
    unauthenticated_rate_limit_note: str
    requires_external_opt_in: bool
    allow_external_llm: bool
    probe_url: str
    docs_url: str
    description: str
    rotated_at: str | None = None
    revoked_at: str | None = None
    last_validated_at: str | None = None
    last_validation_ok: bool | None = None
    last_validation_error: str | None = None
    last_sync_at: str | None = None


class ProviderListResponse(BaseModel):
    """Response envelope listing all configured and public providers."""

    providers: list[ProviderStatusResponse]
    total: int


class ProviderConfigureRequest(BaseModel):
    """Admin request to configure or update a provider credential and/or limits."""

    api_key: str | None = Field(default=None, min_length=8, max_length=512)
    timeout_seconds: float | None = Field(default=None, gt=0.0, le=120.0)
    rate_limit_requests: int | None = Field(default=None, ge=1, le=100000)
    rate_limit_window_seconds: int | None = Field(default=None, ge=1, le=86400)
    base_url_override: str | None = Field(default=None, max_length=512)
    allow_external_override: bool | None = None


class ProviderRotateRequest(BaseModel):
    """Admin request to rotate an existing provider API key."""

    new_api_key: str = Field(..., min_length=8, max_length=512)


class ProviderTestRequest(BaseModel):
    """Optional request body to test an unsaved key before persisting."""

    candidate_api_key: str | None = Field(default=None, min_length=8, max_length=512)
    probe_url_override: str | None = Field(default=None, max_length=512)
    allow_external_override: bool | None = None


class ProviderTestResponse(BaseModel):
    """Sanitized result of probing a provider endpoint."""

    provider_id: str
    ok: bool
    status_code: int | None = None
    latency_ms: float | None = None
    message: str
    rate_limit_remaining: int | None = None


class CredentialAuditItem(BaseModel):
    """Secret-free credential lifecycle audit event."""

    audit_id: int
    provider_id: str
    action: str
    actor: str
    key_version: int | None = None
    secret_fingerprint: str | None = None
    detail: str | None = None
    created_at: str


class CredentialAuditListResponse(BaseModel):
    """Audit event list envelope."""

    events: list[CredentialAuditItem]
    total: int
