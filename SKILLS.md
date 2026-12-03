# SKILLS.md — Technical Capabilities & Engineering Workflows for VulnPrio

This document is the **technical capability, library, and execution-workflow reference** for AI coding agents working on **VulnPrio** (`AI-Driven Vulnerability Prioritization System`).

- [`AGENTS.md`](./AGENTS.md) defines **mandatory rules, guardrails, and boundaries**.
- **`SKILLS.md`** defines **how to apply each technical skill effectively** across VulnPrio's implemented and planned modules.

---

## 1. Skill Dependency Map & Current Status

```mermaid
flowchart TB
    SEC["5. Security Engineering (Implemented Core)"] --> BE["2. Backend Engineering (Partially Implemented)"]
    SEC --> API["4. API Integration (Registry/Probe Implemented; Ingestion Planned)"]
    DB["3. Database Engineering (Schema in db.sql; Secrets Store Implemented)"] --> BE
    DB --> API
    API --> AIML["6. AI/ML & NLP Engineering (Planned: Phases 6–7)"]
    DB --> AIML
    DB --> GRAPH["8. Graph Engineering (Planned: Phase 9)"]
    AIML --> XAI["7. Explainable AI & Stage 2b (Planned: Phases 8, 10–11)"]
    GRAPH --> XAI
    BE --> FE["1. Frontend Engineering (Admin Slice Implemented; Shell/Pages Planned)"]
    XAI --> BE
    FE --> QA["9. Testing & QA (Secrets/RBAC Passing; Full Suite Planned)"]
    BE --> QA
    AIML --> QA
    QA --> OPS["10. DevOps & On-Prem Deployment (Planned: Phase 14)"]
```

| Skill Domain | Current Status | Implemented Artifacts | Planned Modules / Phases |
|---|---|---|---|
| **1. Frontend Engineering** | Partial (Admin slice) | `frontend/package.json`, `tsconfig.json`, `src/lib/apiClient.ts`, `src/features/data-sources/*` | `app/`, `routes/`, `layouts/`, `components/`, 11 remaining `features/*` (Phases 1–2, 12) |
| **2. Backend Engineering** | Partial (App + Admin API) | `config.py`, `api/app.py`, `api/deps.py`, `api/v1/router.py`, `core/security.py`, `modules/data_sources/admin_*` | `modules/` CRUD, auth, findings, analytics, reports (Phases 3, 12) |
| **3. Database Engineering** | Partial (DDL + Secrets Store) | `db.sql` (26 tables), `core/secrets/store.py` (SQLite WAL) | `db/duckdb/` lock & migrations, `db/postgres/` + Alembic (Phase 4) |
| **4. API Integration** | Partial (Catalog + Probe) | `core/secrets/registry.py`, `validator.py`, `rate_limit.py` | `engines/ingestion/*`, `engines/etl/*`, `workers/` (Phase 5) |
| **5. Security Engineering** | **Core Implemented** | `core/secrets/*`, `core/security.py`, `docs/security/api_keys_and_secrets.md` | Full session refresh/revocation, upload limits, E2E security audit (Phases 12–13) |
| **6. AI/ML & NLP Engineering** | Planned | Scaffolded `engines/nlp/`, `engines/stage2a_ml/` | `all-MiniLM-L6-v2`, CWE/CAPEC, LightGBM + isotonic calibration (Phases 6–7) |
| **7. Explainable AI & Stage 2b** | Planned | Scaffolded `engines/stage2b_ranking/`, `explainability/`, `llm/` | Stage 2b multipliers, SHAP `TreeExplainer`, SSVC rules, guarded LLM (Phases 8, 10–11) |
| **8. Graph Engineering** | Planned | Scaffolded `engines/graph/` | NetworkX topology, crown-jewel reachability, blast radius (Phase 9) |
| **9. Testing & QA** | Partial (11 tests passing) | `backend/tests/unit/test_secrets_management.py`, `backend/tests/api/test_admin_providers.py` | `ml_integrity/`, DuckDB persistence, Vitest, Playwright `tests/e2e/` (Phases 1–13) |
| **10. DevOps & Deployment** | Planned | `.gitignore`, `.env.example`, `backend/pyproject.toml`, `deployment/` scaffold | `Dockerfile.api`, `Dockerfile.worker`, `docker-compose.yml`, runbooks (Phase 14) |

---

## 2. Skill 1 — Frontend Engineering

- **Purpose:** Build an accessible, responsive, restrained enterprise UI (`docs/project_overview.md` §5) that visualizes contextual risk without duplicating backend scoring logic.
- **Libraries & Tools:** React 18, TypeScript (`strict: true`), Vite, Tailwind CSS, React Router v6, Axios (`frontend/src/lib/apiClient.ts`), Lucide React, Recharts (analytics), React Flow (attack graph), Vitest + React Testing Library.
- **Project Modules:**
  - *Existing:* `frontend/src/lib/apiClient.ts`, `frontend/src/features/data-sources/` (`ProviderCredentialsSection.tsx`, `ProviderConfigModal.tsx`, `providersApi.ts`, `types.ts`).
  - *Planned:* `app/`, `routes/` (15 routes), `layouts/` (sidebar + topbar), `config/`, `types/` (generated from `contracts/openapi.json`), `components/` (domain-agnostic primitives only), and `features/*`.
- **Recommended Practices:**
  1. Keep each domain self-contained inside `frontend/src/features/<domain>/` (components, hooks, API functions, colocated `*.test.tsx`); avoid cross-importing internal files between features.
  2. Never calculate priority bands (`Critical`/`High`/`Medium`/`Low`), Stage 2a probabilities, or Stage 2b multipliers in React—render backend fields verbatim.
  3. Visually distinguish numeric `0`, `Not Available` (`null`), and `Not Applicable` (e.g., EPSS on `non_cve` findings).
  4. Never prefill or store secret values in `frontend/` or `localStorage`; clear password inputs immediately on modal close/submit (as implemented in `ProviderConfigModal.tsx`).
- **Workflow (Phases 1–2 → 12):**
  1. Establish design tokens (`#F5F7FA`, `#FFFFFF`, `#4263EB`, `#DC5555`, `#E9943A`, `#D6A83E`, `#319B78`) and light/dark themes in `styles/` and `layouts/`.
  2. Build all 12 feature slices against centralized fixtures in `fixtures/mock/` with a visible demo indicator.
  3. In Phase 12, swap mock hooks to typed Axios services consuming `/api/v1/*` and remove `fixtures/mock/` from production imports.
- **Testing Expectations:** `npm run lint`, `npm run test` (Vitest + RTL covering empty, loading, unauthorized, error, and null-display states), and `npm run build` (`tsc -b && vite build`).

---

## 3. Skill 2 — Backend Engineering

- **Purpose:** Expose validated, RBAC-enforced REST APIs under `/api/v1` and orchestrate persistence and analytical engines cleanly.
- **Libraries & Tools:** Python `>=3.11`, FastAPI, Pydantic v2, Pydantic Settings (`config.py`), HTTPX, PyJWT (`core/security.py`), Uvicorn.
- **Project Modules:**
  - *Existing:* `backend/src/vulnprio/config.py`, `core/security.py`, `api/app.py`, `api/deps.py`, `api/v1/router.py`, `modules/data_sources/` (`schemas.py`, `admin_controller.py`, `admin_router.py`).
  - *Planned:* `modules/{auth,engagements,assets,findings,analytics,reports,audit}/`.
- **Recommended Practices:**
  1. Maintain strict layering: `router.py` (HTTP status codes, headers, FastAPI `Depends`) → `controller/service.py` (business orchestration, RBAC checks) → `repo.py` (SQL/DuckDB/Postgres access).
  2. Retrieve config exclusively via `get_settings()` (`Settings`) and register routes in `api/v1/router.py`.
  3. Enforce server-side pagination, filtering, sorting, and strict CORS (`CORS_ORIGINS`); return structured error responses without stack traces or secret echoes.
  4. Export updated OpenAPI contracts to `contracts/openapi.json` whenever DTOs or routes change.
- **Workflow (Phase 3 → 12):**
  1. Define Pydantic v2 request/response DTOs first (keeping `p_key_lgbm`, `context_score`, `final_rank_score`, and `priority` in separate fields).
  2. Implement domain controller/service logic and repository queries, enforcing organization/engagement authorization on every resource access.
  3. Wire routers into `build_v1_router()` and verify via FastAPI `TestClient` / `AdminProvidersController` unit tests.
- **Testing Expectations:** `unittest` / `pytest` covering HTTP 200/201/401/403/404/422 responses, pagination/sorting edge cases, and OpenAPI schema generation.

---

## 4. Skill 3 — Database Engineering

- **Purpose:** Manage VulnPrio's cleanly separated operational, analytical, and secrets stores while respecting DuckDB's single-writer constraint.
- **Libraries & Tools:** DuckDB (`>=1.1`), SQLite3 WAL (`core/secrets/store.py`), optional PostgreSQL 15+ with SQLAlchemy 2.0 + `psycopg` + Alembic (`POSTGRES_ENABLED=true`).
- **Project Modules:**
  - *Existing:* [`db.sql`](./db.sql) (6 PostgreSQL tables + 20 DuckDB tables), `backend/src/vulnprio/core/secrets/store.py`.
  - *Planned:* `backend/src/vulnprio/db/duckdb/` (connection manager, write lock, `schema_migrations` runner), `backend/src/vulnprio/db/postgres/`.
- **Recommended Practices:**
  1. Preserve store ownership:
     - **PostgreSQL (optional):** `roles`, `users`, `organizations`, `organization_memberships`, `user_sessions`, `audit_logs`.
     - **DuckDB (primary analytical store):** `engagements`, `assets`, `data_sources`, `ingestion_runs`, `vulnerability_signals`, `model_versions`, `model_evaluations`, `findings`, `finding_score_breakdowns`, `finding_embeddings` (`FLOAT[384]`), `finding_taxonomy_mappings`, `attack_graph_nodes`, `attack_graph_edges`, `finding_shap_attributions`, `ssvc_decisions`, `finding_llm_narrations`, `remediation_records`.
     - **SQLite WAL (`CREDENTIALS_DB_PATH`):** `provider_credentials`, `credential_audit_events`.
  2. Store `organization_id` and `user_id` as logical IDs in DuckDB without cross-database foreign keys so DuckDB runs cleanly when `POSTGRES_ENABLED=false`.
  3. Serialize all DuckDB writes through `workers/` and `db/duckdb/` locking; avoid PostgreSQL-only syntax (`ON DELETE CASCADE`, `JSONB`, `TIMESTAMPTZ`) in DuckDB DDL.
  4. Use DuckDB's native `array_cosine_similarity()` on `FLOAT[384]` embeddings instead of adding an external vector DB.
- **Workflow (Phase 4):**
  1. Implement idempotent DuckDB migration runner applying Part 2 of `db.sql` and recording versions in `schema_migrations`.
  2. Implement Alembic migrations for Part 1 of `db.sql` when `POSTGRES_ENABLED=true`.
  3. Build repository classes using parameterized queries and analytical indexes (`idx_duck_findings_*`, etc.).
- **Testing Expectations:** Persistence survival across restarts, idempotent re-migration checks, concurrent read + serialized write tests, and backup/restore verification.

---

## 5. Skill 4 — API Integration & Threat-Intelligence Ingestion

- **Purpose:** Reliably ingest public feeds and authenticated threat/credential intelligence with provenance, rate limiting, and zero fabricated values.
- **Libraries & Tools:** HTTPX (`0.28+`), Python `csv`/`json`/`xml.etree` (or `defusedxml`), `core/secrets/` (`PROVIDER_CATALOG`, `SlidingWindowRateLimiter`, `ProviderConnectionValidator`, `SecretsManagementService`).
- **Project Modules:**
  - *Existing:* `backend/src/vulnprio/core/secrets/registry.py`, `rate_limit.py`, `validator.py`, `service.py`.
  - *Planned:* `backend/src/vulnprio/engines/ingestion/`, `engines/etl/`, `workers/cli.py`.
- **Provider Matrix:**
  - **Authenticated / Optional-Key:** `nvd` (`NVD_API_KEY`, 50 req/30s vs 5 req/30s), `hibp` (`HIBP_API_KEY` required, 10 req/60s, k-anonymity only—never send raw passwords), `poc_github` (`GITHUB_TOKEN`, 5000 req/hr vs 60 req/hr), `llm_openai_compat` (`LLM_API_KEY`, optional for local Ollama/vLLM).
  - **Public Unauthenticated Feeds (No Key Required):** `epss`, `cisa_kev`, `cwe`, `exploit_db`, `metasploit`.
- **Recommended Practices:**
  1. Resolve runtime credentials exclusively via `SecretsManagementService.get_runtime_secret(provider_id)`.
  2. Enforce `SlidingWindowRateLimiter`, explicit HTTP timeouts, exponential backoff on `429`/`5xx`, and raw payload caching in `storage/raw/` and `storage/cache/`.
  3. Record `ingestion_runs` and call `SecretsManagementService.record_sync_result()` on completion or failure.
  4. Normalize CVE feeds (`vulnerability_signals`) and manual CSV/JSON pentest uploads (`findings`) with strict file/size/row validation and deterministic deduplication.
- **Workflow (Phase 5):** Build one adapter module per source under `engines/ingestion/`, normalize in `engines/etl/`, and expose `python -m vulnprio.workers.cli ingest`.
- **Testing Expectations:** Adapter fixture tests using `httpx.MockTransport` covering 200 OK, partial records, `401`/`403`, `429`, timeouts, and stale-cache fallback.

---

## 6. Skill 5 — Security Engineering

- **Purpose:** Protect credentials, session tokens, organizational boundaries, logs, and untrusted inputs end-to-end.
- **Libraries & Tools:** `cryptography` (`Fernet` / `MultiFernet` + PBKDF2-HMAC-SHA256 200k iterations), `PyJWT` (HS256), `pydantic.SecretStr`, `SecretRedactingFilter`.
- **Project Modules:**
  - *Existing:* `backend/src/vulnprio/config.py`, `core/security.py`, `core/secrets/{crypto,store,validator,service}.py`, `api/app.py`, `docs/security/api_keys_and_secrets.md`.
- **Recommended Practices:**
  1. **Zero Secret Exposure:** Return `masked_preview` (`****9f2a`) only; never log or serialize `SecretStr` values or `encrypted_secret` columns.
  2. **Master-Key & Provider-Key Lifecycle:** Support `SECRETS_PREVIOUS_MASTER_KEYS` rotation (`EncryptedCredentialStore.reencrypt_all()`), provider `key_version` rotation, and hard revocation (wiping ciphertext and blocking `.env` fallback).
  3. **Log Redaction:** Register every runtime secret with `SecretRedactingFilter` (`configure_logging()` in `app.py`).
  4. **RBAC & Input Hygiene:** Enforce `decode_bearer_token()` + `require_admin()` on `/api/v1/admin/*`; treat imported pentest descriptions and LLM inputs as untrusted text; never commit `.env` or `backend/.env`.
- **Workflow:** Update `PROVIDER_CATALOG` / `Settings` when adding external integrations → wire `SecretRedactingFilter` → validate format/timeouts → verify RBAC and masking tests.
- **Testing Expectations:** Verify 401/403 enforcement, ciphertext-only DB storage, key rotation/revocation, log scrubbing, and regex secret scans on `frontend/` and `*.env.example`.

---

## 7. Skill 6 — AI/ML & NLP Engineering

- **Purpose:** Convert unstructured pentest text into reviewable features and train a leakage-free, calibrated Stage 2a KEV-likelihood estimator.
- **Libraries & Tools:** `sentence-transformers` (`all-MiniLM-L6-v2`, 384-d), `numpy`, `pandas`, `lightgbm`, `scikit-learn` (`IsotonicRegression`, ranking/calibration metrics).
- **Project Modules (Planned — Phases 6–7):** `backend/src/vulnprio/engines/nlp/`, `engines/stage2a_ml/`, `workers/train_model.py`, `storage/models/`, `docs/ml/`.
- **Recommended Practices:**
  1. **Strict Stage 2a Leakage Barrier:** `kev_flag` (`key_flag`) is the **target label**, never an input feature. `stage2a_ml` must **never import** `engines/graph`, `engines/stage2b_ranking`, `asset_criticality`, or credential exposure.
  2. **Uncertainty & Null Preservation:** Keep missing public signals as `NULL`/`NaN` for native LightGBM handling; store CWE/CAPEC NLP suggestions in `finding_taxonomy_mappings` with confidence levels and `review_status='pending_review'`.
  3. **Temporal Validity:** Construct point-in-time historical snapshots and evaluate via rolling-origin forward-chaining—never random K-fold splits and never on post-KEV-override scores.
  4. **Honest Baselines & Versioning:** Compare calibrated `p_key_lgbm` against `raw_cvss`, `raw_epss`, and `cvss_x_epss` across Average Precision, NDCG@10/20/50, Precision@K, Recall@K, Brier Score, and ECE, persisting every run in `model_versions` and `model_evaluations`.
- **Workflow (Phases 6–7):** Compute/persist embeddings (`finding_embeddings`) → extract versioned Stage 2a public matrix → train LightGBM + isotonic calibrator → run temporal evaluation → save artifact & model card.
- **Testing Expectations:** Dedicated `backend/tests/ml_integrity/` suite checking AST/imports and feature columns for zero leakage, temporal ordering, and deterministic feature parity across CVE/non-CVE rows.

---

## 8. Skill 7 — Explainable AI & Contextual Decision Engineering

- **Purpose:** Make every priority score and remediation action transparent, deterministic where required, and optionally narrated without altering scores.
- **Libraries & Tools:** `shap` (`TreeExplainer`), Python deterministic rule/scoring services, `httpx` / local Ollama or vLLM (`LLM_ENABLED=false`, `LLM_ALLOW_EXTERNAL=false` by default).
- **Project Modules (Planned — Phases 8, 10–11):** `backend/src/vulnprio/engines/stage2b_ranking/`, `engines/explainability/`, `engines/llm/`.
- **Recommended Practices:**
  1. **Stage 2b Deterministic Scoring:** Compute `context_score = base_signal × criticality_multiplier × chain_multiplier × credential_multiplier` from centralized constants in `config.py`, apply KEV display override without mutating `p_key_lgbm`, and persist `finding_score_breakdowns`.
  2. **Read-Only What-If Simulation:** `GET /findings/{id}/simulate` recalculates Stage 2b score/rank in memory for a candidate `asset_criticality` without DB writes.
  3. **SHAP vs. Context Separation:** `finding_shap_attributions` explains Stage 2a `p_key_lgbm` only and records `model_version_id`; Stage 2b multipliers are explained separately.
  4. **Deterministic SSVC:** Derive `Act` / `Attend` / `Track` solely from explicit rules over `exploitation`, `automatable`, `technical_impact`, and `mission_wellbeing`, storing `rule_version` and `inputs_json` in `ssvc_decisions`.
  5. **Guarded Non-Scoring LLM:** Pass only validated structured evidence + sanitized, delimited finding text to local Ollama/vLLM; enforce prompt instructions and architecture so LLM outputs (`finding_llm_narrations`) can never mutate scores, ranks, KEV flags, or SSVC labels.
- **Testing Expectations:** Deterministic unit tests for Stage 2b bounds, simulation immutability, SHAP/model-version alignment, SSVC rule tables, and LLM prompt-injection + offline-fallback tests.

---

## 9. Skill 8 — Graph Engineering

- **Purpose:** Model organizational attack paths so chained lower-severity findings on stepping-stone assets escalate appropriately in Stage 2b.
- **Libraries & Tools:** `networkx` (backend directed graph engine), React Flow (frontend visualization only).
- **Project Modules (Planned — Phase 9):** `backend/src/vulnprio/engines/graph/`, `frontend/src/features/attack-graph/`.
- **Recommended Practices:**
  1. Construct `DiGraph` from `attack_graph_nodes` (`asset`, `finding`, `credential`, `privileged_system`, `crown_jewel`, `network_segment`) and `attack_graph_edges`.
  2. Explicitly mark `is_inferred` edges vs. verified topology links; never fabricate unsupported edges.
  3. Compute and persist `reachability_to_crown_jewel`, `enables_admin_takeover`, `blast_radius`, and `betweenness_centrality` for Stage 2b (`chain_multiplier`) consumption only.
  4. Serialize graph nodes, edges, and highlighted crown-jewel paths cleanly for `GET /findings/{id}/chain`.
- **Testing Expectations:** Deterministic NetworkX tests verifying shortest/reachable paths to `is_crown_jewel=TRUE` nodes, centrality bounds, `is_inferred` flagging, and an end-to-end contextual escalation fixture.

---

## 10. Skill 9 — Testing & Quality Assurance

- **Purpose:** Catch regressions, security flaws, and ML leakage across every phase exit gate before advancing.
- **Libraries & Tools:** Python `unittest` / `pytest`, `httpx.MockTransport`, `compileall`, `ruff`, `mypy`, Vitest + React Testing Library, Playwright (`tests/e2e/`).
- **Project Modules:**
  - *Existing:* `backend/tests/unit/test_secrets_management.py`, `backend/tests/api/test_admin_providers.py` (11 tests passing).
  - *Planned:* `backend/tests/integration/`, `backend/tests/ml_integrity/`, `frontend/src/features/*/*.test.tsx`, `tests/e2e/`, `tests/performance/`.
- **Workflow & Verification Commands:**
  - Backend unit/API tests: `python -m unittest discover -s backend/tests -t backend/tests -p "test_*.py" -v` (or `pytest`).
  - Syntax/static checks: `python -m compileall -q backend/src/vulnprio` (plus `ruff check` and `mypy` once dev extras are installed).
  - Frontend checks (Phases 1–2, 12+): `npm run lint && npm run test && npm run build` inside `frontend/`.
  - Always verify exact counts and report mocked vs. live test scope honestly.

---

## 11. Skill 10 — DevOps & On-Premise Deployment

- **Purpose:** Package VulnPrio for reproducible, air-gapped or private on-premise execution with persistent state and zero secret leakage.
- **Libraries & Tools:** Docker, Docker Compose, multi-stage Node/Nginx or Vite build (`frontend`), Python `pyproject.toml` dependency groups (`[api]`, `[ml]`, `[nlp]`, `[postgres]`), `.env` templates.
- **Project Modules:**
  - *Existing:* `.gitignore`, `.env.example`, `backend/.env.example`, `frontend/.env.example`, `backend/pyproject.toml`.
  - *Planned (Phase 14):* `docker-compose.yml`, `backend/Dockerfile.api`, `backend/Dockerfile.worker`, `deployment/docker/`, `deployment/local/`, `docs/operations/`.
- **Recommended Practices:**
  1. **Split API and Worker Images:** Keep `Dockerfile.api` lean (`[api]` extras) while `Dockerfile.worker` includes `[ml]` and `[nlp]` for `python -m vulnprio.workers.cli` ingestion/training jobs.
  2. **Persistent Volumes:** Mount `./storage/` (`duckdb/`, `models/`, `raw/`, `cache/`) and `CREDENTIALS_DB_PATH` outside containers; keep `fixtures/` tracked and read-only.
  3. **Optional Profiles:** Gate `postgres` (`POSTGRES_ENABLED=true`) and local `ollama` (`LLM_ENABLED=true`) behind Docker Compose profiles so minimal deployments stay lightweight.
  4. **CI/CD & Hygiene Gates:** Run syntax/lint/type checks, `ml_integrity/` tests, secret-scan regexes across `frontend/` and `*.env.example`, and health-check probes (`GET /api/v1/health`) on every release.
