"""Centralized Pydantic Settings configuration for VulnPrio.

Loads environment variables from ``backend/.env`` (git-ignored) and the process
environment, wraps every credential in ``pydantic.SecretStr``, and never emits
raw secret values in ``repr()`` or log summaries.
"""

from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Any

from dotenv import dotenv_values
from pydantic import BaseModel, Field, SecretStr, field_validator

try:  # Prefer pydantic-settings when installed
    from pydantic_settings import BaseSettings as _PydanticBaseSettings
    from pydantic_settings import SettingsConfigDict

    _HAS_PYDANTIC_SETTINGS = True
except ImportError:  # Fallback for bare environments with pydantic + python-dotenv
    _HAS_PYDANTIC_SETTINGS = False
    SettingsConfigDict = dict  # type: ignore[misc, assignment]

    class _PydanticBaseSettings(BaseModel):  # type: ignore[no-redef]
        """Lightweight BaseSettings fallback backed by python-dotenv."""

        model_config = {"extra": "ignore"}

        def __init__(self, _env_file: str | Path | None = None, **values: Any) -> None:
            env_path = Path(_env_file) if _env_file else Path(__file__).resolve().parents[2] / ".env"
            file_values = dotenv_values(env_path) if env_path.exists() else {}
            merged: dict[str, Any] = {}
            for field_name in self.__class__.model_fields:
                env_key = field_name.upper()
                if env_key in os.environ:
                    merged[field_name] = os.environ[env_key]
                elif env_key in file_values and file_values[env_key] is not None:
                    merged[field_name] = file_values[env_key]
            merged.update(values)
            super().__init__(**merged)


BACKEND_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_ENV_FILE = BACKEND_ROOT / ".env"

PLACEHOLDER_MARKERS = (
    "replace_with",
    "your_api_key",
    "your-api-key",
    "changeme",
    "change_me",
    "example",
    "dummy",
    "<insert",
)


def is_placeholder_secret(value: str | None) -> bool:
    """Return True if a credential value is empty or looks like an example placeholder."""
    if value is None:
        return True
    cleaned = value.strip()
    if not cleaned:
        return True
    lowered = cleaned.lower()
    return any(marker in lowered for marker in PLACEHOLDER_MARKERS)


class Settings(_PydanticBaseSettings):
    """Centralized, secret-safe application configuration."""

    if _HAS_PYDANTIC_SETTINGS:
        model_config = SettingsConfigDict(
            env_file=str(DEFAULT_ENV_FILE),
            env_file_encoding="utf-8",
            case_sensitive=False,
            extra="ignore",
        )

    # Core service
    app_env: str = Field(default="development")
    log_level: str = Field(default="INFO")
    api_v1_prefix: str = Field(default="/api/v1")
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])

    # Internal cryptographic secrets (never sent to frontend)
    jwt_secret_key: SecretStr = Field(default=SecretStr("dev-only-jwt-secret-change-before-deploy"))
    jwt_algorithm: str = Field(default="HS256")
    access_token_expire_minutes: int = Field(default=30, ge=5, le=1440)
    secrets_master_key: SecretStr = Field(default=SecretStr(""))
    secrets_previous_master_keys: SecretStr = Field(default=SecretStr(""))

    # Persistence paths
    duckdb_path: str = Field(default="../storage/duckdb/vulnprio.duckdb")
    credentials_db_path: str = Field(default="../storage/duckdb/vulnprio_secrets.sqlite3")
    models_dir: str = Field(default="../storage/models")
    postgres_enabled: bool = Field(default=False)
    database_url: SecretStr = Field(default=SecretStr(""))

    # Authenticated / Optional-key Threat-Intel Providers
    nvd_api_key: SecretStr = Field(default=SecretStr(""))
    nvd_timeout_seconds: float = Field(default=15.0, gt=0.0, le=120.0)
    nvd_rate_limit_requests: int = Field(default=50, ge=1)
    nvd_rate_limit_window_seconds: int = Field(default=30, ge=1)

    hibp_api_key: SecretStr = Field(default=SecretStr(""))
    hibp_user_agent: str = Field(default="VulnPrio-Enterprise-Scanner/0.1")
    hibp_timeout_seconds: float = Field(default=15.0, gt=0.0, le=120.0)
    hibp_rate_limit_requests: int = Field(default=10, ge=1)
    hibp_rate_limit_window_seconds: int = Field(default=60, ge=1)

    github_token: SecretStr = Field(default=SecretStr(""))
    github_timeout_seconds: float = Field(default=15.0, gt=0.0, le=120.0)
    github_rate_limit_requests: int = Field(default=5000, ge=1)
    github_rate_limit_window_seconds: int = Field(default=3600, ge=1)

    # Unauthenticated Public Feed timeouts
    epss_timeout_seconds: float = Field(default=15.0, gt=0.0, le=120.0)
    cisa_kev_timeout_seconds: float = Field(default=15.0, gt=0.0, le=120.0)
    cwe_timeout_seconds: float = Field(default=30.0, gt=0.0, le=120.0)
    exploitdb_timeout_seconds: float = Field(default=20.0, gt=0.0, le=120.0)
    metasploit_timeout_seconds: float = Field(default=20.0, gt=0.0, le=120.0)

    # Optional non-scoring LLM Narration
    llm_enabled: bool = Field(default=False)
    llm_provider: str = Field(default="ollama")
    llm_base_url: str = Field(default="http://localhost:11434")
    llm_model: str = Field(default="llama3.1:8b")
    llm_api_key: SecretStr = Field(default=SecretStr(""))
    llm_allow_external: bool = Field(default=False)
    llm_timeout_seconds: float = Field(default=30.0, gt=0.0, le=120.0)
    llm_rate_limit_requests: int = Field(default=60, ge=1)
    llm_rate_limit_window_seconds: int = Field(default=60, ge=1)

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: Any) -> list[str]:
        if isinstance(value, str):
            stripped = value.strip()
            if stripped.startswith("["):
                return list(json.loads(stripped))
            return [item.strip() for item in stripped.split(",") if item.strip()]
        return list(value)

    @field_validator("app_env")
    @classmethod
    def _validate_app_env(cls, value: str) -> str:
        allowed = {"development", "test", "staging", "production"}
        normalized = value.strip().lower()
        if normalized not in allowed:
            raise ValueError(f"APP_ENV must be one of {sorted(allowed)}")
        return normalized

    def get_env_secret(self, field_name: str) -> str | None:
        """Return a non-placeholder secret string from settings, or None if unset."""
        secret_obj = getattr(self, field_name, None)
        if isinstance(secret_obj, SecretStr):
            raw = secret_obj.get_secret_value().strip()
        elif isinstance(secret_obj, str):
            raw = secret_obj.strip()
        else:
            raw = ""
        if is_placeholder_secret(raw):
            return None
        return raw

    def known_secret_values(self) -> list[str]:
        """Return active secret strings solely for log-redaction scrubbing."""
        secret_fields = (
            "jwt_secret_key",
            "secrets_master_key",
            "secrets_previous_master_keys",
            "database_url",
            "nvd_api_key",
            "hibp_api_key",
            "github_token",
            "llm_api_key",
        )
        found: list[str] = []
        for field_name in secret_fields:
            raw = self.get_env_secret(field_name)
            if raw:
                if field_name == "secrets_previous_master_keys":
                    found.extend(part.strip() for part in raw.split(",") if part.strip())
                else:
                    found.append(raw)
        return found

    def masked_summary(self) -> dict[str, Any]:
        """Return a safe, loggable configuration snapshot with all secrets redacted."""
        return {
            "app_env": self.app_env,
            "api_v1_prefix": self.api_v1_prefix,
            "postgres_enabled": self.postgres_enabled,
            "llm_enabled": self.llm_enabled,
            "llm_provider": self.llm_provider,
            "llm_allow_external": self.llm_allow_external,
            "configured_env_secrets": {
                "nvd_api_key": bool(self.get_env_secret("nvd_api_key")),
                "hibp_api_key": bool(self.get_env_secret("hibp_api_key")),
                "github_token": bool(self.get_env_secret("github_token")),
                "llm_api_key": bool(self.get_env_secret("llm_api_key")),
                "secrets_master_key": bool(self.get_env_secret("secrets_master_key")),
            },
        }


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached Settings singleton."""
    return Settings()
