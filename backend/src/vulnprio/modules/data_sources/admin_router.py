"""FastAPI routes for administrator-only provider & credential management."""

from __future__ import annotations

from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status

from vulnprio.core.secrets import CipherUnavailableError, SecretsManagementService
from vulnprio.core.security import (
    AuthenticatedPrincipal,
    AuthenticationError,
    AuthorizationError,
    decode_bearer_token,
    require_admin,
)
from vulnprio.modules.data_sources.admin_controller import (
    AdminProvidersController,
    ProviderNotFoundError,
    ProviderValidationInputError,
)
from vulnprio.modules.data_sources.schemas import (
    CredentialAuditListResponse,
    ProviderConfigureRequest,
    ProviderListResponse,
    ProviderRotateRequest,
    ProviderStatusResponse,
    ProviderTestRequest,
    ProviderTestResponse,
)


def create_admin_providers_router(
    get_secrets_service: Callable[[], SecretsManagementService],
) -> APIRouter:
    """Create the FastAPI router for /admin/providers endpoints."""
    router = APIRouter(prefix="/admin/providers", tags=["admin-providers"])

    def _get_admin_principal(
        authorization: Annotated[str | None, Header(alias="Authorization")] = None,
    ) -> AuthenticatedPrincipal:
        try:
            principal = decode_bearer_token(authorization)
            return require_admin(principal)
        except AuthenticationError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=str(exc),
                headers={"WWW-Authenticate": "Bearer"},
            ) from exc
        except AuthorizationError as exc:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=str(exc),
            ) from exc

    def _get_controller(
        service: Annotated[SecretsManagementService, Depends(get_secrets_service)],
    ) -> AdminProvidersController:
        return AdminProvidersController(service)

    @router.get("", response_model=ProviderListResponse)
    def list_providers(
        principal: Annotated[AuthenticatedPrincipal, Depends(_get_admin_principal)],
        controller: Annotated[AdminProvidersController, Depends(_get_controller)],
    ) -> ProviderListResponse:
        return controller.list_providers(principal)

    @router.get("/audit", response_model=CredentialAuditListResponse)
    def list_credential_audit_events(
        principal: Annotated[AuthenticatedPrincipal, Depends(_get_admin_principal)],
        controller: Annotated[AdminProvidersController, Depends(_get_controller)],
        limit: Annotated[int, Query(ge=1, le=500)] = 100,
    ) -> CredentialAuditListResponse:
        return controller.list_audit_events(principal, limit=limit)

    @router.get("/{provider_id}", response_model=ProviderStatusResponse)
    def get_provider(
        provider_id: str,
        principal: Annotated[AuthenticatedPrincipal, Depends(_get_admin_principal)],
        controller: Annotated[AdminProvidersController, Depends(_get_controller)],
    ) -> ProviderStatusResponse:
        try:
            return controller.get_provider(principal, provider_id)
        except ProviderNotFoundError as exc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    @router.put("/{provider_id}/credential", response_model=ProviderStatusResponse)
    def configure_provider_credential(
        provider_id: str,
        payload: ProviderConfigureRequest,
        principal: Annotated[AuthenticatedPrincipal, Depends(_get_admin_principal)],
        controller: Annotated[AdminProvidersController, Depends(_get_controller)],
    ) -> ProviderStatusResponse:
        try:
            return controller.configure_provider(principal, provider_id, payload)
        except ProviderNotFoundError as exc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
        except ProviderValidationInputError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
            ) from exc
        except CipherUnavailableError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
            ) from exc

    @router.post("/{provider_id}/rotate", response_model=ProviderStatusResponse)
    def rotate_provider_credential(
        provider_id: str,
        payload: ProviderRotateRequest,
        principal: Annotated[AuthenticatedPrincipal, Depends(_get_admin_principal)],
        controller: Annotated[AdminProvidersController, Depends(_get_controller)],
    ) -> ProviderStatusResponse:
        try:
            return controller.rotate_provider_key(principal, provider_id, payload)
        except ProviderNotFoundError as exc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
        except ProviderValidationInputError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
            ) from exc
        except CipherUnavailableError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
            ) from exc

    @router.delete("/{provider_id}/credential", response_model=ProviderStatusResponse)
    def revoke_provider_credential(
        provider_id: str,
        principal: Annotated[AuthenticatedPrincipal, Depends(_get_admin_principal)],
        controller: Annotated[AdminProvidersController, Depends(_get_controller)],
    ) -> ProviderStatusResponse:
        try:
            return controller.revoke_provider_key(principal, provider_id)
        except ProviderNotFoundError as exc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    @router.post("/{provider_id}/test", response_model=ProviderTestResponse)
    def test_provider_connection(
        provider_id: str,
        principal: Annotated[AuthenticatedPrincipal, Depends(_get_admin_principal)],
        controller: Annotated[AdminProvidersController, Depends(_get_controller)],
        payload: ProviderTestRequest | None = None,
    ) -> ProviderTestResponse:
        try:
            return controller.test_provider_connection(principal, provider_id, payload)
        except ProviderNotFoundError as exc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    return router
