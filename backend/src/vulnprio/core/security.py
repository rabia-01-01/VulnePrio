"""Authentication and role-based access control (RBAC) helpers."""

from __future__ import annotations

from dataclasses import dataclass

import jwt

from vulnprio.config import Settings, get_settings


class AuthenticationError(Exception):
    """Raised when a bearer token is missing, malformed, or expired (HTTP 401)."""


class AuthorizationError(Exception):
    """Raised when an authenticated principal lacks required role permissions (HTTP 403)."""


@dataclass(frozen=True)
class AuthenticatedPrincipal:
    """Verified caller identity extracted from a backend-signed JWT."""

    user_id: str
    email: str
    role: str
    organization_id: str | None = None


def decode_bearer_token(authorization_header: str | None, settings: Settings | None = None) -> AuthenticatedPrincipal:
    """Decode and verify a Bearer JWT using backend JWT_SECRET_KEY."""
    if not authorization_header or not authorization_header.startswith("Bearer "):
        raise AuthenticationError("Missing or malformed Authorization Bearer token.")

    token = authorization_header.removeprefix("Bearer ").strip()
    if not token:
        raise AuthenticationError("Empty Bearer token.")

    cfg = settings or get_settings()
    secret = cfg.jwt_secret_key.get_secret_value()
    try:
        payload = jwt.decode(
            token,
            secret,
            algorithms=[cfg.jwt_algorithm],
            options={"require": ["sub", "role", "exp"]},
        )
    except jwt.ExpiredSignatureError as exc:
        raise AuthenticationError("Session token has expired.") from exc
    except jwt.InvalidTokenError as exc:
        raise AuthenticationError("Invalid authentication token.") from exc

    return AuthenticatedPrincipal(
        user_id=str(payload["sub"]),
        email=str(payload.get("email", "")),
        role=str(payload["role"]).lower(),
        organization_id=payload.get("org_id"),
    )


def require_admin(principal: AuthenticatedPrincipal) -> AuthenticatedPrincipal:
    """Enforce strict administrator-only access for credential management."""
    if principal.role != "admin":
        raise AuthorizationError("Administrator role required to manage provider credentials.")
    return principal
