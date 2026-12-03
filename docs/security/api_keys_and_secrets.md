# API Key & Secrets Management Guide — VulnPrio

**Owner:** Backend & Application Security  
**Scope:** Threat-intelligence ingestion feeds, credential-exposure checks, optional LLM narration, and internal service secrets.

---

## 1. External Provider Inventory

### A. Services Requiring or Supporting Credentials

| Provider ID | Service | Auth Requirement | Env Variable | HTTP Header | Rate Limit (Default) | Timeout | Purpose |
|---|---|---|---|---|---|---|---|
| `nvd` | NVD API 2.0 | **Optional** (recommended) | `NVD_API_KEY` | `apiKey: <key>` | 50 req / 30s (5 req / 30s without key) | 15s | CVE records, CVSS vectors, CWE references |
| `hibp` | Have I Been Pwned (v3) | **Required** | `HIBP_API_KEY` | `hibp-api-key: <key>` | 10 req / 60s | 15s | Credential/domain breach signals (raw passwords never sent) |
| `poc_github` | GitHub API (PoC-in-GitHub) | **Optional** (recommended) | `GITHUB_TOKEN` | `Authorization: Bearer <token>` | 5,000 req / hr (60 req / hr unauthenticated) | 15s | Public PoC counts and repository metadata |
| `llm_openai_compat` | Ollama / vLLM / OpenAI-Compatible | **Optional** (local needs none) | `LLM_API_KEY` | `Authorization: Bearer <key>` | 60 req / 60s | 30s | Optional non-scoring explanation narration |

### B. Public Feeds Requiring **No API Key**

| Provider ID | Service | Auth Requirement | Timeout | Notes |
|---|---|---|---|---|
| `epss` | FIRST EPSS Daily CSV / API | **None** | 15s | Daily exploitation probability & percentiles |
| `cisa_kev` | CISA KEV JSON Catalog | **None** | 15s | Known exploited vulnerabilities feed |
| `cwe` | MITRE CWE XML Archive | **None** | 30s | Weakness taxonomy for normalization & NLP mapping |
| `exploit_db` | Exploit-DB Public Index | **None** | 20s | Public exploit availability CSV |
| `metasploit` | Metasploit Module Metadata | **None** | 20s | Public Rapid7 module metadata JSON |

### C. Internal Backend Secrets (Never Configurable from Frontend UI)

- `JWT_SECRET_KEY`: Signs and verifies backend session JWTs.
- `SECRETS_MASTER_KEY`: Master secret used by `FernetSecretCipher` (PBKDF2-HMAC-SHA256, 200,000 iterations) to encrypt DB-stored provider credentials.
- `SECRETS_PREVIOUS_MASTER_KEYS`: Comma-separated retired master keys for zero-downtime key rotation via `MultiFernet`.
- `DATABASE_URL`: PostgreSQL connection string when `POSTGRES_ENABLED=true`.

---

## 2. Configuration & Storage Architecture

1. **Template vs. Local Secret File:**
   - Copy `backend/.env.example` to `backend/.env` (ignored by `.gitignore`).
   - Never commit `backend/.env` or place real keys into `backend/.env.example` or `frontend/`.
2. **Pydantic Settings (`backend/src/vulnprio/config.py`):**
   - Wraps all credentials in `pydantic.SecretStr`.
   - Rejects template placeholder strings (`replace_with...`, `your_api_key...`, `changeme`).
3. **Encrypted Credential Persistence (`backend/src/vulnprio/core/secrets/store.py`):**
   - Stores UI-configured credentials encrypted with `FernetSecretCipher` in an isolated WAL-mode SQLite store (`CREDENTIALS_DB_PATH`) so admin updates never contend with DuckDB's single-writer analytical pipeline lock.
   - Plaintext API keys are **never** stored in the database, returned in API responses, or written to logs (`SecretRedactingFilter`).
4. **Resolution Precedence:**
   - Active encrypted DB credential → `backend/.env` fallback → unconfigured (`None`).
   - If an administrator **revokes** a provider key, `status` becomes `revoked`, ciphertext is wiped, and `get_runtime_secret()` refuses to return any secret until rotated/reconfigured.

---

## 3. Setup Instructions

1. Generate strong internal secrets:
   ```bash
   python -c "import secrets; print('JWT_SECRET_KEY=' + secrets.token_urlsafe(32))"
   python -c "import secrets; print('SECRETS_MASTER_KEY=' + secrets.token_urlsafe(32))"
   ```
2. Copy `backend/.env.example` to `backend/.env` and set the generated keys.
3. Obtain provider credentials only for the authenticated feeds you need:
   - **NVD API 2.0:** Request a free key at NIST NVD Developers (`NVD_API_KEY`).
   - **Have I Been Pwned:** Obtain a v3 subscription key (`HIBP_API_KEY`); set a descriptive `HIBP_USER_AGENT`.
   - **GitHub PoC Collection:** Create a fine-grained **read-only** Personal Access Token with public-repo read access only (`GITHUB_TOKEN`).
   - **LLM Narration (Optional):** Run Ollama locally (`LLM_BASE_URL=http://localhost:11434`, `LLM_ALLOW_EXTERNAL=false`) with no external key. External hosted endpoints require both `LLM_API_KEY` and explicit `LLM_ALLOW_EXTERNAL=true`.
4. Alternatively, an **Administrator** can configure, test, rotate, and revoke provider keys via **Data Sources → API Keys & External Provider Configuration** in the dashboard (`/api/v1/admin/providers/*`).

---

## 4. Key Rotation & Revocation Runbook

### Rotating a Provider API Key
1. Issue a new key in the external provider's portal (e.g., NVD, HIBP, GitHub).
2. In the Admin Dashboard, click **Rotate** on the provider card (or `POST /api/v1/admin/providers/{provider_id}/rotate`).
3. Click **Test** to verify the new credential succeeds, then delete the old key at the provider.
4. `key_version` increments automatically and a secret-free audit record (`rotate`) is logged.

### Revoking a Provider Credential
1. Click **Revoke** on the provider card (or `DELETE /api/v1/admin/providers/{provider_id}/credential`).
2. Encrypted ciphertext and masked previews are immediately wiped, `status` becomes `revoked`, and ingestion falls back to unauthenticated mode (where supported) or pauses safely.

### Rotating `SECRETS_MASTER_KEY`
1. Move the current `SECRETS_MASTER_KEY` into `SECRETS_PREVIOUS_MASTER_KEYS`.
2. Set a newly generated secret as `SECRETS_MASTER_KEY`.
3. Run `EncryptedCredentialStore.reencrypt_all()` to re-wrap every active ciphertext under the new primary key, then remove the retired key from `SECRETS_PREVIOUS_MASTER_KEYS`.

---

## 5. Security Controls Checklist

- [x] Administrator-only RBAC (`require_admin`) enforced server-side on all `/api/v1/admin/providers/*` routes.
- [x] Raw API keys never returned by any HTTP endpoint (only `masked_preview`, e.g., `****9f2a`).
- [x] Automatic log scrubbing (`SecretRedactingFilter`) strips registered secrets and `Bearer`/`apiKey`/`hibp-api-key` headers.
- [x] External LLM hosts blocked unless `LLM_ALLOW_EXTERNAL=true` is explicitly set.
- [x] Per-provider sliding-window rate limiting and explicit HTTP timeouts prevent runaway retries or stalls.
- [x] `.gitignore` excludes `.env`, `backend/.env`, and `storage/`.
