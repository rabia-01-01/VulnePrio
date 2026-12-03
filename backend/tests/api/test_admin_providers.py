"""RBAC and API contract tests for administrator provider management."""

from __future__ import annotations

import base64
import json
import sys
import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path

import httpx
import jwt

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "src"))

from vulnprio.config import Settings
from vulnprio.core.secrets import (
    EncryptedCredentialStore,
    ProviderConnectionValidator,
    SecretRedactingFilter,
    SecretsManagementService,
    SlidingWindowRateLimiter,
)
from vulnprio.core.security import (
    AuthenticationError,
    AuthorizationError,
    decode_bearer_token,
)
from vulnprio.modules.data_sources.admin_controller import (
    AdminProvidersController,
    ProviderNotFoundError,
    ProviderValidationInputError,
)
from vulnprio.modules.data_sources.schemas import (
    ProviderConfigureRequest,
    ProviderRotateRequest,
    ProviderTestRequest,
)


class _TestCipher:
    def encrypt(self, plaintext: str) -> str:
        return "enc:" + base64.urlsafe_b64encode(plaintext.encode("utf-8")).decode("ascii")

    def decrypt(self, ciphertext: str) -> str:
        return base64.urlsafe_b64decode(ciphertext.removeprefix("enc:").encode("ascii")).decode("utf-8")

    def rotate_ciphertext(self, ciphertext: str) -> str:
        return self.encrypt(self.decrypt(ciphertext))


class TestAdminProvidersRBACAndAPI(unittest.TestCase):
    def setUp(self) -> None:
        self.settings = Settings(
            _env_file=None,
            jwt_secret_key="test-jwt-signing-secret-0123456789",
            nvd_api_key="nvd-env-secret-abcd",
        )
        self.store = EncryptedCredentialStore(":memory:", cipher=_TestCipher())
        self.service = SecretsManagementService(
            settings=self.settings,
            store=self.store,
            cipher=_TestCipher(),
            validator=ProviderConnectionValidator(
                rate_limiter=SlidingWindowRateLimiter(),
                redactor=SecretRedactingFilter(),
                transport=httpx.MockTransport(
                    lambda req: httpx.Response(200, json={"status": "healthy"})
                ),
            ),
        )
        self.controller = AdminProvidersController(self.service)

    def tearDown(self) -> None:
        self.store.close()

    def _make_token(self, role: str) -> str:
        payload = {
            "sub": f"user-{role}",
            "email": f"{role}@vulnprio.local",
            "role": role,
            "exp": datetime.now(UTC) + timedelta(minutes=15),
        }
        return jwt.encode(payload, self.settings.jwt_secret_key.get_secret_value(), algorithm="HS256")

    def test_requires_valid_bearer_jwt_and_admin_role(self) -> None:
        with self.assertRaises(AuthenticationError):
            decode_bearer_token(None, settings=self.settings)

        with self.assertRaises(AuthenticationError):
            decode_bearer_token("Bearer invalid.jwt.token", settings=self.settings)

        analyst = decode_bearer_token(f"Bearer {self._make_token('analyst')}", settings=self.settings)
        with self.assertRaises(AuthorizationError):
            self.controller.list_providers(analyst)
        with self.assertRaises(AuthorizationError):
            self.controller.configure_provider(
                analyst, "hibp", ProviderConfigureRequest(api_key="hibp-unauthorized-1234")
            )

    def test_admin_can_configure_test_rotate_and_revoke_without_exposing_secrets(self) -> None:
        admin = decode_bearer_token(f"Bearer {self._make_token('admin')}", settings=self.settings)
        raw_secret = "hibp-admin-configured-secret-9080"

        configured = self.controller.configure_provider(
            admin,
            "hibp",
            ProviderConfigureRequest(
                api_key=raw_secret,
                timeout_seconds=10.0,
                rate_limit_requests=8,
                rate_limit_window_seconds=60,
            ),
        )
        self.assertEqual(configured.masked_preview, "****9080")
        self.assertNotIn(raw_secret, configured.model_dump_json())

        listing = self.controller.list_providers(admin)
        serialized_listing = json.dumps(listing.model_dump())
        self.assertEqual(listing.total, 9)
        self.assertNotIn(raw_secret, serialized_listing)
        self.assertNotIn("nvd-env-secret-abcd", serialized_listing)

        test_res = self.controller.test_provider_connection(
            admin, "hibp", ProviderTestRequest()
        )
        self.assertTrue(test_res.ok)
        self.assertEqual(test_res.status_code, 200)

        rotated = self.controller.rotate_provider_key(
            admin, "nvd", ProviderRotateRequest(new_api_key="nvd-rotated-key-4321")
        )
        self.assertEqual(rotated.masked_preview, "****4321")
        self.assertNotIn("nvd-rotated-key-4321", rotated.model_dump_json())

        revoked = self.controller.revoke_provider_key(admin, "hibp")
        self.assertEqual(revoked.status, "revoked")
        self.assertIsNone(revoked.masked_preview)

        audit = self.controller.list_audit_events(admin)
        self.assertGreaterEqual(audit.total, 4)
        self.assertNotIn(raw_secret, audit.model_dump_json())

    def test_rejects_unknown_provider_and_placeholder_keys(self) -> None:
        admin = decode_bearer_token(f"Bearer {self._make_token('admin')}", settings=self.settings)
        with self.assertRaises(ProviderNotFoundError):
            self.controller.get_provider(admin, "nonexistent_provider")

        with self.assertRaises(ProviderValidationInputError):
            self.controller.configure_provider(
                admin, "nvd", ProviderConfigureRequest(api_key="your_api_key_placeholder")
            )


if __name__ == "__main__":
    unittest.main()
