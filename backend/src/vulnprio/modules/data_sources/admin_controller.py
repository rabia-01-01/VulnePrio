"""Admin-only controller for provider credentials, validation, rotation, and revocation."""

from __future__ import annotations

from dataclasses import asdict

from vulnprio.core.secrets import CipherUnavailableError, SecretsManagementService
from vulnprio.core.security import AuthenticatedPrincipal, require_admin
from vulnprio.modules.data_sources.schemas import (
    CredentialAuditItem,
    CredentialAuditListResponse,
    ProviderConfigureRequest,
    ProviderListResponse,
    ProviderRotateRequest,
    ProviderStatusResponse,
    ProviderTestRequest,
    ProviderTestResponse,
)


class ProviderNotFoundError(LookupError):
    """Raised when provider_id is unknown."""


class ProviderValidationInputError(ValueError):
    """Raised when submitted credential/configuration fails validation."""


class AdminProvidersController:
    """Framework-agnostic admin controller enforcing RBAC and secret-free DTOs."""

    def __init__(self, service: SecretsManagementService) -> None:
        self._service = service

    @staticmethod
    def _to_response(view) -> ProviderStatusResponse:
        return ProviderStatusResponse(**asdict(view))

    def list_providers(self, principal: AuthenticatedPrincipal) -> ProviderListResponse:
        require_admin(principal)
        views = self._service.list_providers()
        return ProviderListResponse(
            providers=[self._to_response(v) for v in views],
            total=len(views),
        )

    def get_provider(
        self, principal: AuthenticatedPrincipal, provider_id: str
    ) -> ProviderStatusResponse:
        require_admin(principal)
        try:
            view = self._service.get_provider(provider_id)
        except KeyError as exc:
            raise ProviderNotFoundError(str(exc)) from exc
        return self._to_response(view)

    def configure_provider(
        self,
        principal: AuthenticatedPrincipal,
        provider_id: str,
        payload: ProviderConfigureRequest,
    ) -> ProviderStatusResponse:
        require_admin(principal)
        try:
            view = self._service.configure_provider(
                provider_id,
                actor=principal.email or principal.user_id,
                api_key=payload.api_key,
                timeout_seconds=payload.timeout_seconds,
                rate_limit_requests=payload.rate_limit_requests,
                rate_limit_window_seconds=payload.rate_limit_window_seconds,
                base_url_override=payload.base_url_override,
                allow_external_override=payload.allow_external_override,
            )
        except KeyError as exc:
            raise ProviderNotFoundError(str(exc)) from exc
        except ValueError as exc:
            raise ProviderValidationInputError(str(exc)) from exc
        except CipherUnavailableError:
            raise
        return self._to_response(view)

    def rotate_provider_key(
        self,
        principal: AuthenticatedPrincipal,
        provider_id: str,
        payload: ProviderRotateRequest,
    ) -> ProviderStatusResponse:
        require_admin(principal)
        try:
            view = self._service.rotate_provider_key(
                provider_id,
                new_api_key=payload.new_api_key,
                actor=principal.email or principal.user_id,
            )
        except KeyError as exc:
            raise ProviderNotFoundError(str(exc)) from exc
        except ValueError as exc:
            raise ProviderValidationInputError(str(exc)) from exc
        return self._to_response(view)

    def revoke_provider_key(
        self,
        principal: AuthenticatedPrincipal,
        provider_id: str,
    ) -> ProviderStatusResponse:
        require_admin(principal)
        try:
            view = self._service.revoke_provider_key(
                provider_id,
                actor=principal.email or principal.user_id,
            )
        except KeyError as exc:
            raise ProviderNotFoundError(str(exc)) from exc
        return self._to_response(view)

    def test_provider_connection(
        self,
        principal: AuthenticatedPrincipal,
        provider_id: str,
        payload: ProviderTestRequest | None = None,
    ) -> ProviderTestResponse:
        require_admin(principal)
        req = payload or ProviderTestRequest()
        try:
            outcome = self._service.test_connection(
                provider_id,
                actor=principal.email or principal.user_id,
                candidate_api_key=req.candidate_api_key,
                probe_url_override=req.probe_url_override,
                allow_external_override=req.allow_external_override,
            )
        except KeyError as exc:
            raise ProviderNotFoundError(str(exc)) from exc
        return ProviderTestResponse(
            provider_id=outcome.provider_id,
            ok=outcome.ok,
            status_code=outcome.status_code,
            latency_ms=outcome.latency_ms,
            message=outcome.message,
            rate_limit_remaining=outcome.rate_limit_remaining,
        )

    def list_audit_events(
        self, principal: AuthenticatedPrincipal, limit: int = 100
    ) -> CredentialAuditListResponse:
        require_admin(principal)
        events = self._service.list_audit_events(limit=limit)
        return CredentialAuditListResponse(
            events=[CredentialAuditItem(**asdict(item)) for item in events],
            total=len(events),
        )
