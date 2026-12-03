# AGENTS.md — AI Coding Agent Instructions for VulnPrio

This file is the authoritative instruction manual for AI coding agents working on **VulnPrio** (`AI-Driven Vulnerability Prioritization System`). Read this file, [`prd.md`](./prd.md), [`docs/implementation_plan.md`](./docs/implementation_plan.md), and [`docs/folder_structure.md`](./docs/folder_structure.md) before modifying any code.

---

## 1. Project Context

**Purpose:** VulnPrio is an on-premise-capable, privacy-preserving **contextual vulnerability prioritization and explanation platform**. It unifies automated CVE scanner findings and manual penetration-test (non-CVE) findings into one ranked remediation queue, combining public threat intelligence with local asset criticality, credential exposure, and attack-chain context.

**Core Pipeline Flow:**
`Ingestion Adapters → ETL / Normalization → NLP (all-MiniLM-L6-v2, CWE/CAPEC) → Unified DuckDB Feature Store → [Stage 2a LightGBM + Isotonic Calibration | NetworkX Attack Graph] → Stage 2b Deterministic Context Re-Ranking → [SHAP TreeExplainer | Deterministic SSVC Rules] → Optional Non-Scoring LLM Narration → FastAPI (/api/v1) → React Dashboard`

**Technology Stack:**
- **Frontend (`frontend/`):** React 18, TypeScript (strict), Vite, Tailwind CSS, React Router, Axios, Lucide React, Recharts (analytics), React Flow (attack graph), Vitest / React Testing Library.
- **Backend (`backend/`):** Python `>=3.11` (`src/` layout), FastAPI, Pydantic v2 & Pydantic Settings, HTTPX, PyJWT, Cryptography (`MultiFernet`), DuckDB (analytical feature store), optional PostgreSQL (operational multi-user store), SQLite WAL (isolated encrypted credentials store).
- **AI / Graph / Explainability:** LightGBM, scikit-learn (isotonic calibration), SHAP (`TreeExplainer`), NetworkX, Sentence-Transformers (`all-MiniLM-L6-v2`), optional local Ollama / vLLM.

---

## 2. Mandatory Development Workflow

1. **Inspect First:** Always inspect the repository tree, [`docs/implementation/feature_gap_matrix.md`](./docs/implementation/feature_gap_matrix.md), and existing modules before creating or editing files.
2. **Never Recreate Implemented Modules:** Reuse and extend what already exists on disk:
   - `backend/src/vulnprio/config.py` (`Settings`, `get_settings`, `is_placeholder_secret`)
   - `backend/src/vulnprio/core/security.py` (`decode_bearer_token`, `require_admin`, `AuthenticatedPrincipal`)
   - `backend/src/vulnprio/core/secrets/` (`registry.py`, `crypto.py`, `rate_limit.py`, `store.py`, `validator.py`, `service.py`)
   - `backend/src/vulnprio/modules/data_sources/` (`schemas.py`, `admin_controller.py`, `admin_router.py`)
   - `backend/src/vulnprio/api/` (`app.py`, `deps.py`, `v1/router.py`)
   - `frontend/src/lib/apiClient.ts` and `frontend/src/features/data-sources/`
3. **Sequential Phased Execution:** Follow [`docs/implementation_plan.md`](./docs/implementation_plan.md) and [`ROADMAP.md`](./ROADMAP.md) in strict order (**Phase 1 → Phase 14**). Do not skip ahead or build backend endpoints before the current phase's exit gate passes.
4. **Smallest Coherent Change:** State the files to create/modify before editing, implement one bounded subtask at a time, test it, and preserve backward compatibility with existing endpoints and schemas.
5. **Flag Open Gaps:** When encountering an unresolved specification item (see `prd.md` §16, e.g., exact Stage 2b constants, `/api/v1` vs. unversioned aliases, or single-tenant behavior when `POSTGRES_ENABLED=false`), record it in [`docs/implementation/decisions.md`](./docs/implementation/decisions.md) rather than inventing silent assumptions.

---

## 3. Repository & Folder Structure Rules

Follow [`docs/folder_structure.md`](./docs/folder_structure.md) strictly:

- **`frontend/src/components/`:** Domain-agnostic UI primitives ONLY (`Button`, `Table`, `Modal`, `Badge`, `Card`). No business logic or API calls.
- **`frontend/src/features/<domain>/`:** Vertical slices (`auth`, `overview`, `findings`, `engagements`, `assets`, `attack-graph`, `analytics`, `explanations`, `data-sources`, `models`, `reports`, `settings`) owning their own components, hooks, API functions, and colocated `*.test.tsx`. Features must not cross-import internal files of other features.
- **`backend/src/vulnprio/api/`:** FastAPI app factory, CORS, logging setup, dependency wiring, and `/v1` router registration only.
- **`backend/src/vulnprio/modules/<domain>/`:** Business domain slices (`schemas.py`, `router.py`, `controller/service.py`, `repo.py`).
- **`backend/src/vulnprio/engines/`:** Isolated analytical/AI engines (`ingestion`, `etl`, `nlp`, `stage2a_ml`, `graph`, `stage2b_ranking`, `explainability`, `llm`).
- **`backend/src/vulnprio/workers/`:** Cross-platform Python CLI batch runners (`python -m vulnprio.workers.cli ...`) that serialize DuckDB writes.
- **`fixtures/` vs. `storage/`:** Tracked sanitized demo/mock data lives in `fixtures/`. Git-ignored runtime state (raw feeds, caches, DuckDB files, model binaries) lives in `storage/`. **Never** place tracked fixtures inside `storage/`.
- **`contracts/`:** Canonical OpenAPI export (`openapi.json`) and shared domain enums.

---

## 4. Frontend Rules

- Use **React + TypeScript (strict)** and **Tailwind CSS** adhering to the palette tokens and restrained enterprise layout in [`docs/project_overview.md`](./docs/project_overview.md) §5.
- **No Business / Scoring Logic in UI:** Never compute priority bands (`Critical`, `High`, `Medium`, `Low`), Stage 2a probabilities, or Stage 2b multipliers in frontend components. Display backend-computed fields.
- **Null vs. Zero Integrity:** Visually distinguish `0`, `Not Available` (`null`), and `Not Applicable` (e.g., EPSS for `non_cve` findings).
- **Phase 2 Mock Discipline:** Keep mock fixtures strictly inside `fixtures/mock/` (bridged via `frontend/src/test/`), mark demo mode visibly in the UI, and remove all mock data from production runtime paths in Phase 12.
- **State & Accessibility:** Handle loading, empty, stale-source, unauthorized, and error states on every view. Maintain keyboard navigation, focus styles, semantic HTML, light/dark theme support, and non-color-only severity indicators.
- **Zero Secrets:** Never embed API keys, internal secrets, or admin credentials in `frontend/`, `VITE_*` variables, or `localStorage`. Reuse `frontend/src/lib/apiClient.ts`.

---

## 5. Backend Rules

- Follow **FastAPI + Pydantic v2** with strict separation: `router` (HTTP/auth/status codes) → `controller`/`service` (use-case orchestration) → `repository` (SQL/DuckDB/Postgres access).
- Load configuration exclusively via `vulnprio.config.get_settings()` (`Settings` in `backend/src/vulnprio/config.py`).
- Mount routes under `API_V1_PREFIX` (`/api/v1`) in `backend/src/vulnprio/api/v1/router.py` unless an explicit compatibility alias is approved.
- Enforce server-side pagination, filtering, sorting, strict CORS (`CORS_ORIGINS`), and structured error responses without leaking stack traces or secrets.
- Export updated OpenAPI contracts to `contracts/openapi.json` whenever routes or DTOs change.
- Validate all uploaded CSV/JSON files (MIME/extension, byte size, row limits) and treat imported finding descriptions/report text as untrusted input.

---

## 6. Database Rules (`db.sql`)

Follow [`db.sql`](./db.sql) as the canonical schema contract:

1. **Dual-Store Ownership:**
   - **PostgreSQL (optional, `POSTGRES_ENABLED`):** Operational multi-user entities ONLY (`roles`, `users`, `organizations`, `organization_memberships`, `user_sessions`, `audit_logs`).
   - **DuckDB (primary analytical & feature store):** Engagements, assets, threat-intel ingestion, unified CVE/non-CVE findings, 384-d embeddings (`FLOAT[384]`), CWE/CAPEC mappings, ML model versions & evaluations, Stage 2b breakdowns, attack graph, SHAP, SSVC, LLM narrations, and remediation history.
   - **SQLite WAL (`CREDENTIALS_DB_PATH`):** Isolated encrypted credential store (`provider_credentials`, `credential_audit_events`) in `core/secrets/store.py` so admin UI key updates never block on DuckDB locks.
2. **DuckDB Single-Writer Constraint:** Serialize all pipeline/ETL/training writes through `vulnprio/workers/` and `db/duckdb/` write locks. Never execute concurrent DuckDB writes from parallel FastAPI request handlers.
3. **Cross-Store Logical Keys:** Keep `organization_id` and `user_id` as logical IDs in DuckDB without cross-database foreign keys so DuckDB runs cleanly when `POSTGRES_ENABLED=false`.
4. **Nullable & Column Separation:** Never coerce missing signals to `0`. Keep `p_key_lgbm`, `context_score`, `kev_override_applied`, `final_rank_score`, and `priority` in separate columns.

---

## 7. API Keys, Secrets & Security Rules

- **Preserve Existing Secrets Architecture:** All external provider credentials (`NVD_API_KEY`, `HIBP_API_KEY`, `GITHUB_TOKEN`, `LLM_API_KEY`) and public feeds (`epss`, `cisa_kev`, `cwe`, `exploit_db`, `metasploit`) are governed by `backend/src/vulnprio/core/secrets/`.
- **Encrypted Storage & Masking:** Store UI-managed credentials encrypted via `FernetSecretCipher` (`SECRETS_MASTER_KEY`). Return **only** `masked_preview` (e.g., `****9f2a`) in API responses. Never return plaintext keys from any HTTP endpoint.
- **Log Scrubbing:** Keep `SecretRedactingFilter` registered via `configure_logging()` in `app.py` and register newly added runtime secrets with the redactor.
- **RBAC Enforcement:** Enforce `require_admin` (`core/security.py`) on all `/api/v1/admin/*` endpoints and role/organization/engagement authorization checks on all domain endpoints.
- **Env Hygiene:** Never commit `.env` or `backend/.env`. Only commit `.env.example` files with blank values or obvious placeholders. Never expose `JWT_SECRET_KEY`, `SECRETS_MASTER_KEY`, or `DATABASE_URL` to the UI.
- **HIBP & Password Safety:** Never store plaintext user passwords and never transmit raw passwords to HIBP.

---

## 8. AI / ML, Graph, SSVC & LLM Rules

1. **Stage 2a Leakage Barrier (`engines/stage2a_ml/`):**
   - `kev_flag` (`key_flag`) is the **target label**, never an input feature.
   - `stage2a_ml` **must never import** `engines/graph`, `engines/stage2b_ranking`, `asset_criticality`, credential exposure, or graph features.
   - Evaluate Stage 2a strictly on `p_key_lgbm` (after isotonic calibration) using temporal rolling-origin / forward-chaining splits—never evaluate on post-KEV-override final scores.
2. **Stage 2b Deterministic Context Scoring (`engines/stage2b_ranking/`):**
   - Compute `context_score = base_signal × criticality_multiplier × chain_multiplier × credential_multiplier` using centralized constants in `config.py`.
   - Persist full component breakdowns in `finding_score_breakdowns`.
   - What-if simulation (`GET /findings/{id}/simulate`) must be strictly read-only and never mutate persisted assets or findings.
3. **NetworkX Attack Graph (`engines/graph/`):**
   - Compute topology and centrality features (`reachability_to_crown_jewel`, `enables_admin_takeover`, `blast_radius`, `betweenness_centrality`) on the backend and distinguish `is_inferred` edges explicitly.
4. **SHAP & Deterministic SSVC (`engines/explainability/`):**
   - SHAP `TreeExplainer` explains Stage 2a `p_key_lgbm` only and records `model_version_id`.
   - SSVC (`Act` / `Attend` / `Track`) is 100% deterministic rule logic with `rule_version` and `inputs_json`—never ML- or LLM-generated.
5. **Optional Non-Scoring LLM (`engines/llm/`):**
   - Default `LLM_ENABLED=false` and `LLM_ALLOW_EXTERNAL=false` (local Ollama/vLLM preferred).
   - Sanitize and delimit untrusted finding descriptions to defend against prompt injection.
   - The LLM has **zero authority** to compute, alter, or override scores, priorities, ranks, KEV flags, or SSVC labels. The system must operate fully when the LLM is disabled or unreachable.

---

## 9. Testing Requirements

Run relevant automated checks after every meaningful modification and never claim tests pass without executing them after your final edit:

- **Backend Unit & API Tests:**
  ```bash
  python -m unittest discover -s backend/tests -t backend/tests -p "test_*.py" -v
  # or once dev extras are installed:
  pytest
  ```
- **Backend Syntax / Type / Lint Checks:**
  ```bash
  python -m compileall -q backend/src/vulnprio
  # and when ruff/mypy are installed:
  ruff check backend/src backend/tests && mypy backend/src
  ```
- **ML Integrity Tests (`backend/tests/ml_integrity/`):** Must run on any change to `engines/stage2a_ml/`, `engines/stage2b_ranking/`, `engines/graph/`, or feature pipelines to verify zero target/context leakage and temporal split validity.
- **Security & Secret Hygiene Checks:** Verify RBAC (401/403), log redaction, encrypted DB persistence, prompt-injection tests, and scan `frontend/` and `*.env.example` for leaked secrets.
- **Frontend & E2E Tests (Phases 1–2, 12–13):** Run `npm run lint`, `npm run test`, `npm run build` inside `frontend/`, and Playwright E2E acceptance suites in `tests/e2e/`.

---

## 10. Code Quality Standards

- **No Duplication:** Extract shared helpers rather than duplicating validation, SQL queries, or UI primitives.
- **Small, Single-Purpose Modules:** Keep functions focused with shallow nesting and early returns; avoid monolithic "god files" or bloated route handlers.
- **No Fake Implementations:** Never leave placeholder API endpoints returning fake success data, hardcoded ML metrics, fabricated CVE/exploit evidence, or mocked production code paths.
- **Minimal Dependencies:** Do not add new packages or external infrastructure (e.g., separate vector DBs) when existing tools (DuckDB `array_cosine_similarity`, NetworkX, Pydantic) already satisfy the requirement.
- **Preserve Existing Behavior:** Do not break working modules or existing tests when adding new phases.

---

## 11. Documentation Discipline

Whenever you change architecture, folder boundaries, endpoints, schemas, scoring constants, or phase progress, update the matching documentation in the same change:

- Schema changes → [`db.sql`](./db.sql) and [`prd.md`](./prd.md) §9
- Layout/boundary changes → [`docs/folder_structure.md`](./docs/folder_structure.md) and [`docs/implementation/decisions.md`](./docs/implementation/decisions.md)
- Phase progress & status → [`docs/implementation_plan.md`](./docs/implementation_plan.md) §10, [`docs/implementation/feature_gap_matrix.md`](./docs/implementation/feature_gap_matrix.md), and [`ROADMAP.md`](./ROADMAP.md)
- Secrets/provider changes → [`docs/security/api_keys_and_secrets.md`](./docs/security/api_keys_and_secrets.md) and `backend/.env.example`

---

## 12. Required Agent Completion Report

After completing every task or phase subtask, conclude with an accurate report covering:

1. **Phase & Subtask Completed:** Exact phase/step from `ROADMAP.md` / `implementation_plan.md`.
2. **Features Implemented:** Concrete behavior added (distinguishing implemented vs. mocked/pending).
3. **Files Created or Modified:** Exact clickable paths.
4. **Commands Executed:** Exact CLI commands run.
5. **Actual Test & Check Results:** Observed pass/fail counts, scope, and any skipped checks due to missing runtime dependencies.
6. **Known Issues / Limitations:** Any blockers, environment gaps, or unresolved design decisions.
7. **Next Development Task:** The exact next bounded subtask in sequence.
