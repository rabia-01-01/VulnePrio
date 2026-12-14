# VulnPrio — Scalable Phase-by-Phase Engineering Roadmap

**Project:** AI-Driven Vulnerability Prioritization System (`VulnPrio`)  
**Goal:** Context-aware, explainable prioritization of CVE and non-CVE security findings for privacy-preserving, on-premise deployment.  
**Governance & References:** [`AGENTS.md`](./AGENTS.md) · [`SKILLS.md`](./SKILLS.md) · [`prd.md`](./prd.md) · [`db.sql`](./db.sql) · [`docs/project_overview.md`](./docs/project_overview.md) · [`docs/implementation_plan.md`](./docs/implementation_plan.md) · [`docs/folder_structure.md`](./docs/folder_structure.md)

---

## 1. Live Project Baseline (Verified on Disk)

| Area / Artifact | Status | Implemented Assets | Remaining Work |
|---|---|---|---|
| **Governance, Architecture & Specs** | **Complete** | `AGENTS.md`, `SKILLS.md`, `prd.md`, `docs/*`, `README.md`, `.gitignore`, `.env.example` | Resolve 6 open ADRs in `docs/implementation/decisions.md` at phase gates |
| **Database Schema Blueprint** | **Complete** | [`db.sql`](./db.sql) (6 PostgreSQL + 20 DuckDB tables = 26 tables) | Runtime migration runners in `db/duckdb/` & `db/postgres/` (Phase 4) |
| **Backend Config, RBAC & Secrets Core** | **Implemented & Tested** | `backend/pyproject.toml`, `config.py`, `core/security.py`, `core/secrets/*`, `api/{app,deps,v1/router}.py`, `modules/data_sources/admin_*`, `docs/security/api_keys_and_secrets.md` | Remaining domain modules (`auth`, `engagements`, `assets`, `findings`, `analytics`, `reports`, `audit`) |
| **Frontend App (Phase 1–2 Complete)** | **Phase 2 Complete (Mock Mode)** | `AppShell`, `AuthLayout`, 16 UI primitives, all 15 routes across 12 feature slices (`overview`, `findings`, `engagements`, `assets`, `attack-graph`, `analytics`, `explanations`, `data-sources`, `models`, `reports`, `settings`, `auth`), `fixtures/mock/vulnprioDemoData.json`, `lib/formatters.ts`, `test/mockStore.tsx` | Phase 12 live `/api/v1` integration & removal of `fixtures/mock/` from runtime bundle |
| **Test Suite** | **Partial (11 Backend + 10 Frontend passing)** | `backend/tests/{unit,api}/*` (11/11), `frontend/src/{app/App,lib/formatters,features/findings/Findings}.test.*` (10/10) | Install `backend[api,dev]` deps; add ML, DB & Playwright E2E suites |
| **AI/ML, Graph, XAI, LLM & Docker** | **Not Started** | Directory scaffolds only (`engines/*`, `workers/`, `deployment/`) | Phases 5–14 |

---

## 2. Milestones & True Dependency Graph (DAG)

> **Critical Sequencing Fix:** NetworkX Attack Graph (**Phase 9**) produces `reachability_to_crown_jewel`, `enables_admin_takeover`, `blast_radius`, and `betweenness_centrality` consumed by Stage 2b (**Phase 8**). Therefore, **Phase 9 executes before Phase 8**, while running in parallel with Stage 2a LightGBM (**Phase 7**) once Phase 6 completes.

```mermaid
flowchart LR
    M0["M0: Phase 0 Governance, db.sql & Secrets Core (Done)"] --> P1["Phase 1: Frontend Shell & Design System"]
    P1 --> P2["Phase 2: Mock-Backed Analyst UI (M1 Demo)"]
    P2 --> P3["Phase 3: FastAPI Contracts & Core APIs"]
    P3 --> P4["Phase 4: DuckDB & Optional PostgreSQL"]
    P4 --> P5["Phase 5: Ingestion Adapters, ETL & Feature Store (M2 Data)"]
    P5 --> P6["Phase 6: NLP Embeddings & CWE/CAPEC Mapping"]
    P6 --> P7["Phase 7: Stage 2a LightGBM & Temporal Eval"]
    P4 --> P9["Phase 9: NetworkX Attack Graph"]
    P6 --> P9
    P7 --> P8["Phase 8: Stage 2b Context Ranking & What-If"]
    P9 --> P8
    P8 --> P10["Phase 10: SHAP & Deterministic SSVC"]
    P10 --> P11["Phase 11: Optional Guarded LLM Narration (M3 Engines)"]
    P2 --> P12["Phase 12: Full Frontend/API/AI Integration"]
    P11 --> P12
    P12 --> P13["Phase 13: Security, ML Integrity & Acceptance"]
    P13 --> P14["Phase 14: Docker Deployment & Handover (M4 Release)"]
```

| Milestone | Phases Included | Target Outcome |
|---|---|---|
| **M0 — Foundation & Security Core** | Phase 0 (+ Secrets/RBAC slice) | Scalable repo, `db.sql`, `prd.md`, `AGENTS.md`, `SKILLS.md`, encrypted provider secrets & admin API |
| **M1 — Interactive Frontend Prototype** | Phases 1–2 | Complete React + TypeScript analyst experience running on isolated `fixtures/mock/` data |
| **M2 — API & Data Backbone** | Phases 3–5 | FastAPI `/api/v1` contracts, DuckDB/PostgreSQL persistence, and 8 threat-intel ingestion pipelines |
| **M3 — AI, Graph & Explainability Engines** | Phases 6, 7, 9, 8, 10, 11 | Embeddings, leakage-free LightGBM, NetworkX graph, Stage 2b scoring, SHAP, SSVC, guarded LLM |
| **M4 — Integrated & Hardened Release** | Phases 12–14 | Live end-to-end app, security/ML/E2E verification, and reproducible Docker Compose deployment |

---

## 3. Open Decisions Schedule (`prd.md` §16 Gates)

Record each resolution in [`docs/implementation/decisions.md`](./docs/implementation/decisions.md) before coding the gated phase:

| Decision ID | Unresolved Gap (`prd.md` §16) | Must Resolve Before | Target Owner |
|---|---|---|---|
| **ADR-005** | API versioning policy: strict `/api/v1/*` vs. unversioned `/health` compatibility alias | Phase 3.1 | `api/v1/router.py` |
| **ADR-006** | Single-tenant default `organization_id` & auth behavior when `POSTGRES_ENABLED=false` | Phase 3.2 / 4.2 | `core/security.py`, `db/` |
| **ADR-007** | Reconcile `provider_credentials` / `credential_audit_events` SQLite WAL vs. `db.sql` DDL | Phase 4.1 | `db.sql`, `core/secrets/store.py` |
| **ADR-008** | Exact Stage 2b multiplier constants, CWE prior weights, and `Critical/High/Medium/Low` thresholds | Phase 8.1 | `config.py`, `stage2b_ranking/` |
| **ADR-009** | Unified Data Source health (`data_sources`) + credential state (`provider_credentials`) merge rules | Phase 5.3 / 12.4 | `modules/data_sources/` |

---

## 4. Non-Negotiable Architecture Guardrails

1. **Extend, Never Recreate:** Reuse `config.py`, `core/security.py`, `core/secrets/*`, `modules/data_sources/admin_*`, `api/app.py`, `frontend/src/lib/apiClient.ts`, and `frontend/src/features/data-sources/*`.
2. **Stage 2a Leakage Barrier:** `engines/stage2a_ml/` predicts `kev_flag` (`key_flag`) from public CVE signals only—never import `engines/graph/`, `engines/stage2b_ranking/`, `asset_criticality`, or credential exposure.
3. **Score & Null Integrity:** Keep `cvss_base_score`, `epss_score`, `p_key_lgbm`, `context_score`, `kev_override_applied`, and `final_rank_score` separate; never coerce `NULL` to `0`.
4. **Deterministic SSVC & Non-Scoring LLM:** SSVC (`Act`/`Attend`/`Track`) is pure rule logic; optional LLM narration cannot mutate scores, ranks, KEV flags, or SSVC labels.
5. **DuckDB Single-Writer Discipline:** All batch ingestion, NLP, and training writes serialize through `workers/` + `db/duckdb/` write locks.

---

## 5. Detailed Phase-by-Phase Roadmap (Bounded Work Packages)

### Phase 0 — Repository Audit, Scalable Structure & Security Baseline
- **Status:** **Complete**
- **Implemented Assets:** `docs/*`, `ROADMAP.md`, `prd.md`, `AGENTS.md`, `SKILLS.md`, `db.sql`, `.gitignore`, `.env.example`, `backend/src/vulnprio/{config.py,core/*,api/*,modules/data_sources/*}`, `frontend/src/features/data-sources/*`, `backend/tests/{unit,api}/*` (11/11 passing).
- **Exit Gate:** Met.

---

### Phase 1 — Frontend Foundation & Design System
- **Status:** **Complete** (`npm run test` 3/3 passing; `tsc -b && vite build` clean)
- **Depends on:** Phase 0
- **Implemented Assets:** `frontend/{index.html,vite.config.ts,tailwind.config.ts,postcss.config.js}`, `frontend/src/styles/index.css`, `frontend/src/config/{navigation.ts,theme.tsx}`, `frontend/src/layouts/{AppShell.tsx,AuthLayout.tsx}`, `frontend/src/components/*` (`Button`, `IconButton`, `Badge`, `Card`, `DataTable`, `Select`, `SearchInput`, `Tabs`, `Modal`, `Tooltip`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState`, `PageHeader`), `frontend/src/routes/AppRoutes.tsx` (15 routes), `frontend/src/app/{App,ErrorBoundary,App.test}.tsx`, `frontend/src/main.tsx`.
- **Exit Gate:** Met. All 15 routes render inside the responsive shell, active sidebar routing works, light/dark theme persists, and build/tests pass with zero backend API calls.

---

### Phase 2 — Complete Frontend Modules with Mock Data (**Milestone M1**)
- **Status:** **Complete** (`npx tsc --noEmit`, `npm run test` 10/10, and `npm run build` pass)
- **Depends on:** Phase 1
- **Implemented Assets:** `fixtures/mock/vulnprioDemoData.json`, `frontend/src/types/mock.ts`, `frontend/src/lib/formatters.ts`, `frontend/src/test/mockStore.tsx`, `frontend/src/features/{overview,findings,engagements,assets,attack-graph,analytics,explanations,data-sources,models,reports,settings,auth}/*`, `frontend/src/routes/AppRoutes.tsx`, `frontend/src/lib/formatters.test.ts`, `frontend/src/features/findings/Findings.test.tsx`, `frontend/src/app/App.test.tsx`.
- **Exit Gate:** Met. End-to-end analyst journey works on centralized mock fixtures with visible `Demo / Mock Mode` indicators, `0` vs. `Not Available` vs. `Not Applicable` integrity, CSV import validation, and CSV export.

---

### Phase 3 — Backend Foundation & API Contracts
- **Status:** **Partial** (`config.py`, `api/app.py`, `v1/router.py`, `security.py`, and `/admin/providers/*` already implemented)
- **Depends on:** Phase 0 + Phase 2 DTO stabilization + **ADR-005** & **ADR-006**
- **Reuse Existing Assets:** `backend/pyproject.toml`, `config.py`, `core/security.py`, `api/{app,deps,v1/router}.py`, `modules/data_sources/`
- **Work Packages:**
  - **3.1 Runtime & Middleware Hardening:** Install `backend[api,dev]`, add correlation/request-ID middleware and standardized JSON error envelopes in `api/app.py` (preserving `SecretRedactingFilter` and CORS).
  - **3.2 Auth & Domain Module Skeletons:** Define Pydantic v2 schemas, controllers, and routers under `modules/{auth,engagements,assets,findings,analytics,reports,audit}/` with server-side pagination/filtering/sorting and engagement/org RBAC.
  - **3.3 Core Read Contracts & OpenAPI Export:** Implement contract-validated routes (`/health`, `/findings`, `/findings/{id}`, `/findings/{id}/simulate`, `/findings/{id}/chain`, `/findings/{id}/similar`, `/engagements/{id}/overview`) and export `contracts/openapi.json` → `frontend/src/types/`.
- **Exit Gate:** Live FastAPI `TestClient` suite, `ruff`, `mypy`, and OpenAPI contract export pass without duplicating existing secrets/admin routes.

---

### Phase 4 — Database & Persistence Layer
- **Status:** **Partial** (`db.sql` complete; `core/secrets/store.py` SQLite WAL implemented)
- **Depends on:** Phase 3 + **ADR-007**
- **Reuse Existing Assets:** `db.sql`, `backend/src/vulnprio/core/secrets/store.py`
- **Work Packages:**
  - **4.1 DuckDB Engine & Migrations:** Implement `db/duckdb/` connection manager, serialized single-writer lock, and idempotent migration runner applying Part 2 of `db.sql` (`schema_migrations`).
  - **4.2 Optional PostgreSQL Store:** Implement `db/postgres/` async/SQLAlchemy engine + Alembic migrations for Part 1 of `db.sql` (`roles`, `users`, `organizations`, `organization_memberships`, `user_sessions`, `audit_logs`) gated by `POSTGRES_ENABLED`.
  - **4.3 Repositories & Demo Seeding:** Implement `modules/*/repo.py`, `workers/` seed loader reading `fixtures/demo/` → `storage/duckdb/`, and backup/restore docs in `docs/operations/`.
- **Exit Gate:** Records survive restarts, re-running migrations is idempotent, and concurrent API reads + serialized worker writes pass without DuckDB lock errors.

---

### Phase 5 — Data Ingestion, ETL & Unified Feature Store (**Milestone M2**)
- **Status:** **Partial** (`PROVIDER_CATALOG`, `ProviderConnectionValidator`, `SlidingWindowRateLimiter`, and `SecretsManagementService` already implemented)
- **Depends on:** Phase 4 + **ADR-009**
- **Reuse Existing Assets:** `core/secrets/{registry,rate_limit,validator,service}.py`, `modules/data_sources/admin_*`
- **Work Packages:**
  - **5.1 Public & Authenticated Adapters:** Implement `engines/ingestion/` adapters (`nvd`, `epss`, `cisa_kev`, `cwe`, `exploit_db`, `metasploit`, `poc_github`, `hibp` k-anonymity) fetching credentials via `SecretsManagementService.get_runtime_secret()` and caching raw payloads in `storage/raw/` & `storage/cache/`.
  - **5.2 ETL Normalization & Manual Import:** Build `engines/etl/` normalizing CVE feeds (`vulnerability_signals`) and validated CSV/JSON pentest uploads (`findings`) with deterministic deduplication, `source_timestamps_json`, and `ingestion_runs` provenance.
  - **5.3 Worker CLI Orchestration:** Expose `python -m vulnprio.workers.cli ingest`, updating `data_sources` health and `record_sync_result()`.
- **Exit Gate:** Pipeline ingests available feeds via `httpx.MockTransport` and live smoke checks, handles outages gracefully without fabricating signals, and writes serialized DuckDB rows.

---

### Phase 6 — NLP Embeddings, Taxonomy Mapping & Feature Engineering
- **Status:** **Planned**
- **Depends on:** Phase 5
- **Work Packages:**
  - **6.1 Embeddings & Cosine Search:** Integrate `all-MiniLM-L6-v2` in `engines/nlp/` to persist 384-d vectors in `finding_embeddings` and power `GET /api/v1/findings/{id}/similar` via DuckDB `array_cosine_similarity()`.
  - **6.2 CWE/CAPEC Mapping & Review:** Map free-text non-CVE findings to CWE/CAPEC candidates in `finding_taxonomy_mappings` with confidence tiers and `review_status='pending_review'`.
  - **6.3 Versioned Feature Contracts:** Build isolated Stage 2a public feature extraction (`stage2a_ml/features.py`) separate from Stage 2b context features (`stage2b_ranking/features.py`), preserving `NULL` semantics.
- **Exit Gate:** Deterministic embeddings/features for fixed inputs; uncertain NLP mappings never auto-promoted; CVE/non-CVE feature parity tests pass.

---

### Phase 7 — Stage 2a LightGBM Model & Temporal Evaluation
- **Status:** **Planned** (Can run in parallel with Phase 9)
- **Depends on:** Phase 6
- **Work Packages:**
  - **7.1 Point-in-Time Snapshots & Leakage Tests:** Build historical training snapshots targeting `kev_flag` and write `backend/tests/ml_integrity/` verifying `kev_flag`, `asset_criticality`, credential exposure, and graph features are absent from Stage 2a.
  - **7.2 Training, Calibration & Temporal Eval:** Train LightGBM + isotonic regression (`p_key_lgbm`), evaluate via rolling-origin forward-chaining against `raw_cvss`, `raw_epss`, and `cvss_x_epss` (AP, NDCG@10/20/50, Precision@K, Recall@K, Brier, ECE).
  - **7.3 Model Registry & Cards:** Persist `model_versions`, `model_evaluations`, artifacts in `storage/models/`, CLI `python -m vulnprio.workers.cli train`, and model cards in `docs/ml/`.
- **Exit Gate:** `tests/ml_integrity/` passes; all displayed metrics come from real temporal held-out evaluations.

---

### Phase 9 — NetworkX Attack Graph & Chain Analysis *(Executes Before Phase 8)*
- **Status:** **Planned** (Parallelizable with Phase 7)
- **Depends on:** Phases 4–6
- **Work Packages:**
  - **9.1 Graph Builder & Edge Provenance:** Build directed `DiGraph` in `engines/graph/` from `assets`, `findings`, credentials, and topology (`attack_graph_nodes`, `attack_graph_edges`), marking `is_inferred` explicitly.
  - **9.2 Topological Metrics & Chain API:** Compute `reachability_to_crown_jewel`, `enables_admin_takeover`, `blast_radius`, and `betweenness_centrality`; expose React Flow payloads via `GET /api/v1/findings/{id}/chain`.
  - **9.3 Demo Escalation Fixture:** Create a documented multi-hop escalation scenario in `fixtures/demo/`.
- **Exit Gate:** Graph metrics and path tests pass; inferred edges are distinguished; outputs feed Stage 2b only.

---

### Phase 8 — Stage 2b Context-Aware Re-Ranking & What-If Simulation
- **Status:** **Planned**
- **Depends on:** Phases 6, 7, and 9 + **ADR-008**
- **Work Packages:**
  - **8.1 Centralized Scoring Config & Multipliers:** Define exact Stage 2b constants and priority cutoffs in `config.py`; implement `base_signal` (`p_key_lgbm` / `epss_fallback` / `cwe_prior`), `criticality_multiplier`, `chain_multiplier`, and `credential_multiplier` in `engines/stage2b_ranking/`.
  - **8.2 KEV Override & Breakdown Persistence:** Compute `context_score`, `final_rank_score`, `priority`, `baseline_rank`, `final_rank`, `rank_movement`, and persist `finding_score_breakdowns` without mutating raw `p_key_lgbm`.
  - **8.3 Read-Only Simulation:** Implement `GET /api/v1/findings/{id}/simulate` for what-if `asset_criticality` scenarios with strict DB immutability tests.
- **Exit Gate:** Every score is reproducible from `finding_score_breakdowns` + config version; simulation never mutates persisted records.

---

### Phase 10 — SHAP & Deterministic SSVC Explainability
- **Status:** **Planned**
- **Depends on:** Phases 7, 8, and 9
- **Work Packages:**
  - **10.1 SHAP TreeExplainer:** Compute per-finding Stage 2a attributions persisted in `finding_shap_attributions` linked to `model_version_id`.
  - **10.2 Deterministic SSVC Engine:** Implement rule-based `Act` / `Attend` / `Track` classifier (`ssvc_decisions` with `rule_version` and `inputs_json`), strictly free of ML/LLM inference.
- **Exit Gate:** SHAP traces to `model_version_id`; SSVC outputs are 100% deterministic across unit tests.

---

### Phase 11 — Optional Guarded LLM Narration (**Milestone M3**)
- **Status:** **Planned**
- **Depends on:** Phase 10
- **Reuse Existing Assets:** `SecretsManagementService` (`llm_openai_compat`), `LLM_ALLOW_EXTERNAL=false` privacy guard in `validator.py`
- **Work Packages:**
  - **11.1 Provider Adapter & Prompt Guardrails:** Implement `engines/llm/` for local Ollama/vLLM, sanitizing/delimiting untrusted finding text and feeding only computed scores, SHAP, SSVC, and graph facts.
  - **11.2 Persistence, Fallbacks & Injection Tests:** Persist `finding_llm_narrations` with provenance, enforce timeouts/offline fallbacks, and test prompt-injection resistance + zero score-mutation authority.
- **Exit Gate:** Full app works with `LLM_ENABLED=false` or offline LLM; prompt-injection security tests pass.

---

### Phase 12 — Full Frontend / Backend / AI Integration
- **Status:** **Planned**
- **Depends on:** Phases 2–11
- **Work Packages:**
  - **12.1 Auth & Protected Routes:** Connect JWT login/refresh/logout (`modules/auth/`) and role-aware route guards in `frontend/src/routes/`.
  - **12.2 Live Feature Wiring:** Connect all 12 React feature slices to `/api/v1/*` using generated types (`contracts/openapi.json` → `frontend/src/types/`), removing `fixtures/mock/` from production builds.
  - **12.3 Resilient UI States:** Verify loading, empty, stale-feed, rate-limited, unauthorized, and offline-LLM states end-to-end.
- **Exit Gate:** Complete analyst and admin journeys run against persisted DuckDB/PostgreSQL/SQLite data with zero mocked production paths.

---

### Phase 13 — Security Hardening, Reliability & Acceptance Testing
- **Status:** **Planned** (Secrets/RBAC unit tests already passing)
- **Depends on:** Phase 12
- **Work Packages:**
  - **13.1 Full Verification Suites:** Execute frontend Vitest/accessibility tests, backend unit/API/authz/upload tests, `ml_integrity/` leakage checks, graph/SHAP/SSVC/LLM-injection tests, and Playwright E2E (`tests/e2e/`).
  - **13.2 Security & Performance Audits:** Verify password hashing, JWT revocation, parameterized SQL, CORS, rate limits, log scrubbing, secret scanning, and API/ingestion benchmarks (`tests/performance/`).
- **Exit Gate:** Zero unresolved critical security issues; E2E acceptance suite passes; audit & benchmark reports published in `docs/security/`.

---

### Phase 14 — Docker Deployment & Handover (**Milestone M4**)
- **Status:** **Planned**
- **Depends on:** Phase 13
- **Work Packages:**
  - **14.1 Containerization & Compose:** Build frontend multi-stage image, lean `backend/Dockerfile.api`, ML-enabled `backend/Dockerfile.worker`, and `docker-compose.yml` with persistent `storage/` volumes, health checks, and optional `postgres` / `ollama` profiles.
  - **14.2 Operations Runbooks & Clean-Machine Demo:** Finalize setup, migration, backup/restore, and troubleshooting guides in `docs/operations/` and validate fresh-machine startup using `fixtures/demo/`.
- **Exit Gate:** Clean machine boots the stack, seeds sanitized demo data, and completes the full analyst + admin workflow end-to-end.

---

## 6. Immediate Next Action

1. Resolve **ADR-005** (`/api/v1` vs. unversioned aliases) and **ADR-006** (`POSTGRES_ENABLED=false` single-tenant org/auth behavior) in `docs/implementation/decisions.md`.
2. Install `backend[api,dev]` in `.venv/` and begin **Phase 3.1–3.3** (`backend/src/vulnprio/api/`, `modules/*`, `contracts/openapi.json`).
