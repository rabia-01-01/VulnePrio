"""Unit and security tests for VulnPrio API key and secrets management."""

from __future__ import annotations

import base64
import logging
import sqlite3
import sys
import unittest
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "src"))

from vulnprio.config import Settings, is_placeholder_secret
from vulnprio.core.secrets import (
    PROVIDER_CATALOG,
    AuthRequirement,
    EncryptedCredentialStore,
    ProviderConnectionValidator,
    SecretRedactingFilter,
    SecretsManagementService,
    SlidingWindowRateLimiter,
    mask_secret,
)


class _DeterministicTestCipher:
    """Test-only reversible envelope cipher used when optional cryptography isn't installed."""

    def encrypt(self, plaintext: str) -> str:
        if not plaintext:
            raise ValueError("Empty secret")
        encoded = base64.urlsafe_b64encode(plaintext.encode("utf-8")).decode("ascii")
        return f"test-enc-v1:{encoded}"

    def decrypt(self, ciphertext: str) -> str:
        if not ciphertext.startswith("test-enc-v1:"):
            raise ValueError("Tampered ciphertext")
        payload = ciphertext.removeprefix("test-enc-v1:")
        return base64.urlsafe_b64decode(payload.encode("ascii")).decode("utf-8")

    def rotate_ciphertext(self, ciphertext: str) -> str:
        return self.encrypt(self.decrypt(ciphertext))


class TestProviderInventoryAndConfig(unittest.TestCase):
    def test_provider_inventory_classifies_auth_and_public_feeds(self) -> None:
        self.assertEqual(PROVIDER_CATALOG["nvd"].auth_requirement, AuthRequirement.OPTIONAL)
        self.assertEqual(PROVIDER_CATALOG["hibp"].auth_requirement, AuthRequirement.REQUIRED)
        self.assertEqual(PROVIDER_CATALOG["poc_github"].auth_requirement, AuthRequirement.OPTIONAL)
        self.assertEqual(
            PROVIDER_CATALOG["llm_openai_compat"].auth_requirement, AuthRequirement.OPTIONAL
        )
        for public_id in ("epss", "cisa_kev", "cwe", "exploit_db", "metasploit"):
            self.assertEqual(
                PROVIDER_CATALOG[public_id].auth_requirement,
                AuthRequirement.NONE,
                msg=f"{public_id} should not require an API key",
            )

    def test_placeholder_detection_and_masking(self) -> None:
        self.assertTrue(is_placeholder_secret(""))
        self.assertTrue(is_placeholder_secret("replace_with_generated_secret"))
        self.assertTrue(is_placeholder_secret("your_api_key_here"))
        self.assertFalse(is_placeholder_secret("nvd-real-token-987654"))

        self.assertIsNone(mask_secret(None))
        self.assertEqual(mask_secret("short"), "********")
        self.assertEqual(mask_secret("nvd-secret-key-9f2a"), "****9f2a")

    def test_settings_masked_summary_never_exposes_raw_secrets(self) -> None:
        fake_key = "nvd-super-secret-value-1234"
        cfg = Settings(
            _env_file=None,
            nvd_api_key=fake_key,
            jwt_secret_key="jwt-super-secret-value-5678",
        )
        summary_str = str(cfg.masked_summary())
        self.assertNotIn(fake_key, summary_str)
        self.assertTrue(cfg.masked_summary()["configured_env_secrets"]["nvd_api_key"])


class TestSecretsStorageRotationAndRedaction(unittest.TestCase):
    def setUp(self) -> None:
        self.settings = Settings(
            _env_file=None,
            nvd_api_key="env-nvd-fallback-key-7777",
            llm_allow_external=False,
        )
        self.store = EncryptedCredentialStore(":memory:", cipher=_DeterministicTestCipher())
        self.redactor = SecretRedactingFilter()
        self.service = SecretsManagementService(
            settings=self.settings,
            store=self.store,
            cipher=_DeterministicTestCipher(),
            validator=ProviderConnectionValidator(
                rate_limiter=SlidingWindowRateLimiter(),
                redactor=self.redactor,
                transport=httpx.MockTransport(
                    lambda req: httpx.Response(200, json={"ok": True})
                ),
            ),
            redactor=self.redactor,
        )

    def tearDown(self) -> None:
        self.store.close()

    def test_encrypted_storage_never_stores_plaintext_in_database(self) -> None:
        secret_value = "hibp-live-secret-abcdef99"
        view = self.service.configure_provider(
            "hibp",
            actor="admin@vulnprio.local",
            api_key=secret_value,
            timeout_seconds=12.0,
        )
        self.assertEqual(view.masked_preview, "****ef99")
        self.assertEqual(view.credential_source, "database_encrypted")
        self.assertEqual(view.key_version, 1)

        raw_row = self.store._conn.execute(
            "SELECT encrypted_secret, masked_preview FROM provider_credentials WHERE provider_id = 'hibp'"
        ).fetchone()
        self.assertIsNotNone(raw_row)
        self.assertNotIn(secret_value, raw_row["encrypted_secret"])
        self.assertNotIn(secret_value, str(raw_row["masked_preview"]))
        self.assertEqual(self.service.get_runtime_secret("hibp"), secret_value)

    def test_key_rotation_and_revocation_lifecycle(self) -> None:
        self.service.configure_provider(
            "nvd", actor="admin@vulnprio.local", api_key="nvd-first-secret-1111"
        )
        rotated = self.service.rotate_provider_key(
            "nvd", new_api_key="nvd-second-secret-2222", actor="admin@vulnprio.local"
        )
        self.assertEqual(rotated.key_version, 2)
        self.assertEqual(rotated.masked_preview, "****2222")
        self.assertIsNotNone(rotated.rotated_at)
        self.assertEqual(self.service.get_runtime_secret("nvd"), "nvd-second-secret-2222")

        revoked = self.service.revoke_provider_key("nvd", actor="admin@vulnprio.local")
        self.assertEqual(revoked.status, "revoked")
        self.assertEqual(revoked.credential_source, "revoked")
        self.assertIsNone(revoked.masked_preview)
        # Revocation must NOT silently fall back to .env secret
        self.assertIsNone(self.service.get_runtime_secret("nvd"))

        actions = [ev.action for ev in self.service.list_audit_events()]
        self.assertIn("rotate", actions)
        self.assertIn("revoke", actions)

    def test_log_redaction_filter_scrubs_secrets_and_headers(self) -> None:
        raw_secret = "ghp_sensitiveTokenValue998877"
        self.redactor.register_secret(raw_secret)
        record = logging.LogRecord(
            name="vulnprio.test",
            level=logging.INFO,
            pathname=__file__,
            lineno=1,
            msg="Calling GitHub with Bearer %s and apiKey=my_other_secret_1234",
            args=(raw_secret,),
            exc_info=None,
        )
        self.redactor.filter(record)
        rendered = record.getMessage()
        self.assertNotIn(raw_secret, rendered)
        self.assertNotIn("my_other_secret_1234", rendered)
        self.assertIn("[REDACTED]", rendered)


class TestValidatorRateLimitAndErrorHandling(unittest.TestCase):
    def test_rate_limiter_enforces_quota(self) -> None:
        now = [100.0]
        limiter = SlidingWindowRateLimiter(clock=lambda: now[0])
        self.assertTrue(limiter.check_and_consume("nvd", 2, 30).allowed)
        self.assertTrue(limiter.check_and_consume("nvd", 2, 30).allowed)
        blocked = limiter.check_and_consume("nvd", 2, 30)
        self.assertFalse(blocked.allowed)
        self.assertGreater(blocked.retry_after_seconds, 0.0)

        now[0] = 131.0
        self.assertTrue(limiter.check_and_consume("nvd", 2, 30).allowed)

    def test_connection_validation_handles_401_429_timeout_and_external_llm_guard(self) -> None:
        secret = "hibp-bad-secret-value-4321"
        redactor = SecretRedactingFilter([secret])

        # 401 unauthorized never echoes key
        validator_401 = ProviderConnectionValidator(
            rate_limiter=SlidingWindowRateLimiter(),
            redactor=redactor,
            transport=httpx.MockTransport(lambda req: httpx.Response(401)),
        )
        outcome_401 = validator_401.probe(
            PROVIDER_CATALOG["hibp"],
            api_key=secret,
            timeout_seconds=5.0,
            rate_limit_requests=10,
            rate_limit_window_seconds=60,
        )
        self.assertFalse(outcome_401.ok)
        self.assertEqual(outcome_401.status_code, 401)
        self.assertNotIn(secret, outcome_401.message)

        # 429 rate limited
        validator_429 = ProviderConnectionValidator(
            rate_limiter=SlidingWindowRateLimiter(),
            redactor=redactor,
            transport=httpx.MockTransport(lambda req: httpx.Response(429)),
        )
        outcome_429 = validator_429.probe(
            PROVIDER_CATALOG["nvd"],
            api_key=None,
            timeout_seconds=5.0,
            rate_limit_requests=5,
            rate_limit_window_seconds=30,
        )
        self.assertFalse(outcome_429.ok)
        self.assertEqual(outcome_429.status_code, 429)

        # Timeout
        def _raise_timeout(req: httpx.Request) -> httpx.Response:
            raise httpx.ReadTimeout("timed out", request=req)

        validator_timeout = ProviderConnectionValidator(
            rate_limiter=SlidingWindowRateLimiter(),
            redactor=redactor,
            transport=httpx.MockTransport(_raise_timeout),
        )
        outcome_to = validator_timeout.probe(
            PROVIDER_CATALOG["epss"],
            api_key=None,
            timeout_seconds=2.5,
            rate_limit_requests=10,
            rate_limit_window_seconds=60,
        )
        self.assertFalse(outcome_to.ok)
        self.assertIn("timed out", outcome_to.message.lower())

        # External LLM privacy policy enforcement
        outcome_llm = validator_401.probe(
            PROVIDER_CATALOG["llm_openai_compat"],
            api_key="sk-external-test-key-0000",
            timeout_seconds=10.0,
            rate_limit_requests=10,
            rate_limit_window_seconds=60,
            probe_url="https://api.openai.com/v1/models",
            allow_external_llm=False,
        )
        self.assertFalse(outcome_llm.ok)
        self.assertIn("privacy policy", outcome_llm.message.lower())


if __name__ == "__main__":
    unittest.main()
