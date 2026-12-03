# Product Requirements Document (PRD) — VulnPrio
## AI-Driven Vulnerability Prioritization System

**Document:** `prd.md`  
**Product Name:** VulnPrio (`AI-Driven Vulnerability Prioritization System`)  
**Version:** 1.0  
**Primary Source Documents:** [`docs/project_overview.md`](./docs/project_overview.md), [`db.sql`](./db.sql), [`backend/src/vulnprio/api/app.py`](./backend/src/vulnprio/api/app.py), [`backend/src/vulnprio/config.py`](./backend/src/vulnprio/config.py), [`backend/.env.example`](./backend/.env.example), [`docs/security/api_keys_and_secrets.md`](./docs/security/api_keys_and_secrets.md)

---

## 1. Document Purpose & Current Implementation Baseline

This Product Requirements Document (PRD) serves as the single authoritative engineering specification for **VulnPrio**. It strictly distinguishes **currently implemented capabilities** on disk from **planned capabilities** defined in the project specification.

### 1.1 Existing vs. Planned Baseline

| Capability Area | Current Status | Ground-Truth Artifacts on Disk |
|---|---|---|
| Architecture, Roadmap & Schema Blueprint | **Implemented (Docs & SQL)** | `docs/project_overview.md`, `docs/implementation_plan.md`, `docs/folder_structure.md`, `ROADMAP.md`, `db.sql` |
| Backend Configuration & Logging | **Implemented** | `backend/src/vulnprio/config.py` (`Settings`), `backend/src/vulnprio/api/app.py` (`create_app`, `configure_logging`, `SecretRedactingFilter`), `backend/.env.example`, `.env.example` |
| API Key & Secrets Management Engine | **Implemented** | `backend/src/vulnprio/core/secrets/` (`registry.py`, `crypto.py`, `store.py`, `rate_limit.py`, `validator.py`, `service.py`) |
| Admin Provider REST API & RBAC Guard | **Implemented** | `backend/src/vulnprio/core/security.py`, `backend/src/vulnprio/api/v1/router.py` (`/api/v1/health`), `backend/src/vulnprio/modules/data_sources/` (`/api/v1/admin/providers/*`) |
| Admin Provider React Components | **Implemented (Slice Only)** | `frontend/src/lib/apiClient.ts`, `frontend/src/features/data-sources/` (`ProviderCredentialsSection.tsx`, `ProviderConfigModal.tsx`, `providersApi.ts`, `types.ts`) |
| Secrets & RBAC Unit Tests | **Implemented (11 tests passing)** | `backend/tests/unit/test_secrets_management.py`, `backend/tests/api/test_admin_providers.py` |
| Frontend App Shell & 11 Remaining UI Modules | **Planned (Phases 1–2)** | Scaffolded empty directories under `frontend/src/` (`app/`, `routes/`, `layouts/`, `components/`, `features/*`) |
| Operational DB (PostgreSQL) & Analytical DB (DuckDB) Runners | **Planned (Phase 4)** | Schemas specified in `db.sql`; runtime adapters under `backend/src/vulnprio/db/` not yet implemented |
| Ingestion Adapters, ETL, NLP, LightGBM, Graph, SHAP, SSVC, LLM | **Planned (Phases 5–11)** | Scaffolded empty packages under `backend/src/vulnprio/engines/` and `workers/` |
| Full Integration, Security Hardening & Docker | **Planned (Phases 12–14)** | `deployment/` and `tests/e2e/` scaffolded; `docker-compose.yml` and Dockerfiles not yet created |

---

## 2. Product Vision, Objectives & Scope

### 2.1 Vision
Security teams suffer from alert fatigue when relying solely on static technical severity (**CVSS**), raw exploitation probability (**EPSS**), or **CISA KEV** flags—none of which capture organizational asset criticality, credential exposure, attack-chain reachability, or manual penetration-test findings. **VulnPrio** is a privacy-preserving, on-premise-capable **contextual prioritization and explanation layer** that unifies CVE and non-CVE findings into a single transparent remediation queue.

### 2.2 Core Objectives
1. **CVE & Non-CVE Parity:** Represent automated CVE scanner results and manual penetration-test findings in a single unified schema and ranking workflow.
2. **Two-Stage Context-Aware Prioritization:** Separate public threat-signal modeling (**Stage 2a**, LightGBM calibrated probability `p_key_lgbm`) from deterministic organizational re-ranking (**Stage 2b**, asset criticality, attack-graph chains, credential exposure).
3. **Full Auditability & Explainability:** Expose mathematical feature attributions (**SHAP**), deterministic decision labels (**SSVC v2.0-style**: `Act` / `Attend` / `Track`), transparent score breakdowns, and optional evidence-grounded **LLM narration**.
4. **Privacy-First On-Premise Operation:** Keep sensitive organizational topology, findings, and API credentials inside the self-hosted boundary; disable external LLMs unless explicitly opted in.
5. **Evidence Over Invention:** Preserve unavailable/non-applicable signals as `NULL` (never silently coerced to `0`) and report missing or rate-limited feeds honestly.

### 2.3 Scope Boundaries

**In Scope:**
- Interactive React + TypeScript + Tailwind CSS dashboard (15 routes across 12 feature areas).
- FastAPI REST backend with JWT authentication, RBAC, and centralized secret management.
- Unified DuckDB analytical & feature store + optional PostgreSQL operational store.
- Ingestion adapters for NVD 2.0, EPSS, CISA KEV, CWE, Exploit-DB, Metasploit, PoC-in-GitHub, and HIBP.
- `all-MiniLM-L6-v2` (384-d) embeddings, CWE/CAPEC mapping, and DuckDB cosine similarity.
- Stage 2a LightGBM + isotonic calibration, Stage 2b deterministic re-ranking, what-if simulation.
- NetworkX attack-graph analysis visualized with React Flow.
- SHAP `TreeExplainer`, deterministic SSVC decisions, and optional guarded local LLM narration (Ollama/vLLM).
- CSV/JSON finding import, CSV (initial) & PDF (later) reporting, and Docker Compose deployment.

**Explicitly Out of Scope:**
- Internet-scale zero-day exploit prediction from scratch.
- Automated exploitation, payload delivery, or offensive actions.
- Allowing an LLM to compute, adjust, or override scores, ranks, KEV flags, or SSVC labels.
- Sending raw passwords to HIBP or sensitive client findings to cloud LLMs by default.
- Distributed graph databases or separate vector databases unless scale later justifies them.

---

## 3. Target Users & User Roles

Per `docs/project_overview.md` §4 and `db.sql` (`roles` table), role permissions must be enforced server-side in FastAPI services—never merely hidden in the React UI.

| Role Identifier | Persona | Primary Responsibilities | Restricted Actions |
|---|---|---|---|
| `admin` | System Administrator | Manage users, roles, orgs, engagements, assets; configure/rotate/revoke/test API provider keys; trigger manual source syncs; inspect `audit_logs` & `credential_audit_events`. | Cannot alter raw ML probabilities or override SSVC rules manually. |
| `analyst` | Security Analyst | Review ranked CVE/non-CVE findings; inspect signals, Stage 2a/2b breakdowns, attack chains, SHAP/SSVC; request LLM narration; run read-only what-if simulations; update remediation status; export reports. | Cannot access `/api/v1/admin/providers/*` or system secrets. |
| `pentester` | Penetration Tester | Create, edit, and import (CSV/JSON) manual non-CVE findings; map/review CWE/CAPEC suggestions; inspect attack paths and remediation verification. | Cannot manage provider credentials or system-wide user roles. |
| `ml_engineer` | Data / ML Engineer | Maintain ingestion/ETL pipelines; train, calibrate, and evaluate Stage 2a LightGBM models; inspect model cards, temporal folds, and data quality. | Cannot access unmasked external API keys via UI; bound by org authorization. |

---

## 4. Functional Requirements by Application Module

### FR-01: Overview Dashboard (`Planned — Phases 1–2, 12`)
- **FR-01.1:** Display engagement selector, data freshness / last pipeline update timestamp, and urgent findings ordered by `final_rank_score`.
- **FR-01.2:** Render KPI cards derived from persisted backend data: total findings, findings by priority (`Critical`, `High`, `Medium`, `Low`), findings requiring action (`Act`), KEV-listed count, critical systems at risk, and CVE vs. non-CVE counts.
- **FR-01.3:** Provide search/filter/sort entry points and a contextual detail drawer updating on row selection.
- **FR-01.4:** Render distinct loading, empty, stale-data, and error states; visibly label demo/mock mode during Phase 2.

### FR-02: Findings Management (`Planned — Phases 2, 5, 12`)
- **FR-02.1:** Display a unified paginated table of `cve` and `non_cve` findings with priority, rank, title, CVE/CWE ID, type, CVSS, EPSS, KEV status, `p_key_lgbm`, `final_rank_score`, affected asset, `rank_movement`, and `remediation_status`.
- **FR-02.2:** Support search (CVE, CWE, title, description, asset), multi-facet filters (priority, type, KEV, exploit availability, engagement, asset, remediation status), and sorting (risk score, priority, CVSS, EPSS, asset criticality, rank movement).
- **FR-02.3:** Support creating/editing manual findings and importing CSV/JSON findings with MIME/size/row-count limits and row-level validation errors.
- **FR-02.4:** Support bulk selection, analyst assignment, remediation status transitions logged to `remediation_records`, and CSV export of filtered rows.

### FR-03: Finding Detail, What-If Simulation & Semantic Similarity (`Planned — Phases 2, 6, 8, 10–12`)
- **FR-03.1:** Show raw public signals (`cvss_base_score`, `cvss_vector`, `epss_score`, `epss_percentile`, `kev_flag`, `kev_date_added`, exploit/Metasploit/PoC counts) with explicit visual distinction between `0`, `Not Available` (`NULL`), and `Not Applicable` (e.g., EPSS for `non_cve`).
- **FR-03.2:** Show `baseline_rank` vs. `final_rank`, `rank_movement`, Stage 2a `p_key_lgbm`, and full Stage 2b breakdown (`base_signal_source`, `criticality_multiplier`, `chain_multiplier`, `credential_multiplier`, `kev_override_applied`, `scoring_config_version`).
- **FR-03.3:** Embed attack-chain preview, SHAP attributions, SSVC decision points, optional LLM narration, and remediation history.
- **FR-03.4 (What-If Simulation):** Allow analysts to test an alternative `asset_criticality` (1–5) via `GET /findings/{id}/simulate`, returning recalculated score/rank/delta without persisting or mutating the asset or finding.
- **FR-03.5 (Semantic Similarity):** Query `finding_embeddings` via DuckDB `array_cosine_similarity()` (`GET /findings/{id}/similar`) with optional engagement/type filters.

### FR-04: Engagement & Asset Management (`Planned — Phases 2, 4, 12`)
- **FR-04.1:** Create, view, update, and archive `engagements` scoped to `organization_id`, including KPI summaries, biggest upward/downward rank movers, and crown-jewel exposure.
- **FR-04.2:** Manage `assets` with `asset_identifier`, `asset_type`, `environment`, `ip_address`/`hostname`, `operating_system`, `network_zone`, `internet_exposed`, `criticality_rating` (1–5), `is_crown_jewel`, and linked findings.

### FR-05: Attack Graph & Chain Analysis (`Planned — Phases 2, 9, 12`)
- **FR-05.1:** Compute directed graphs in NetworkX from `attack_graph_nodes` (`asset`, `finding`, `credential`, `privileged_system`, `crown_jewel`, `network_segment`) and `attack_graph_edges`.
- **FR-05.2:** Calculate `reachability_to_crown_jewel`, `enables_admin_takeover`, `blast_radius`, and `betweenness_centrality` and feed them into Stage 2b only.
- **FR-05.3:** Explicitly flag `is_inferred` edges vs. verified relationships; visualize with React Flow (pan, zoom, fit-to-view, type filters, legend, crown-jewel path highlighting).

### FR-06: Risk Analytics (`Planned — Phases 2, 12`)
- **FR-06.1:** Provide Recharts analytics for priority mix, CVE vs. non-CVE distribution, risk score & EPSS distributions, asset criticality vs. finding count, top risky assets, KEV stats, remediation progress, and biggest rank movers.
- **FR-06.2:** Render time-trend charts **only** when historical snapshots exist; otherwise display an explicit empty/unavailable state.

### FR-07: Explainability (SHAP, SSVC & LLM Narration) (`Planned — Phases 2, 10–12`)
- **FR-07.1:** Compute per-finding SHAP `TreeExplainer` values for Stage 2a (`finding_shap_attributions`), keeping model attributions separate from Stage 2b multiplier explanations.
- **FR-07.2:** Compute deterministic SSVC labels (`Act`, `Attend`, `Track`) from `exploitation`, `automatable`, `technical_impact`, and `mission_wellbeing` stored with `rule_version` and `inputs_json` in `ssvc_decisions`.
- **FR-07.3:** Generate optional LLM narrations (`finding_llm_narrations`) strictly grounded in computed evidence and clearly badged as AI-generated explanatory text.

### FR-08: Data Sources & Admin Credential Management (`Partially Implemented`)
- **FR-08.1 (Implemented — Backend + React Slice):** Administrator-only management of external provider credentials (`nvd`, `hibp`, `poc_github`, `llm_openai_compat`) and unauthenticated feed configurations (`epss`, `cisa_kev`, `cwe`, `exploit_db`, `metasploit`), including encrypted storage, key rotation, revocation, live probe testing, rate-limit/timeout overrides, and lifecycle audit logs.
- **FR-08.2 (Planned — Phase 5):** Ingestion orchestration (`workers/`), source health & `ingestion_runs` tracking, and manual sync triggers from the dashboard.

### FR-09: ML Model Registry & Evaluation (`Planned — Phases 2, 7, 12`)
- **FR-09.1:** Track `model_versions` (`version`, `algorithm`, `calibration_method`, `feature_schema_version`, `training_window_start/end`, `feature_list_json`, `deployment_status`, `limitations_notes`).
- **FR-09.2:** Display genuine `model_evaluations` metrics (Average Precision, NDCG@10/20/50, Precision@K, Recall@K, Brier Score, ECE) compared against `raw_cvss`, `raw_epss`, and `cvss_x_epss` on identical rolling-origin temporal folds.

### FR-10: Reports (`Planned — Phases 2, 12`)
- **FR-10.1:** Export filtered findings and engagement executive summaries to CSV initially (recording generation timestamp, engagement, active filters, and data freshness), with PDF export as a later deliverable.

### FR-11: Authentication, Settings & Audit (`Partially Implemented`)
- **FR-11.1 (Implemented — Backend JWT Helper):** Bearer JWT decoding and `require_admin` RBAC enforcement (`core/security.py`).
- **FR-11.2 (Planned — Phases 3, 12–13):** Login/logout/refresh endpoints (`users`, `user_sessions`), user & role CRUD, organization scoping, audit log viewer, and user preferences (theme/notifications).

---

## 5. Detailed User Workflows

### Workflow 1: Analyst Contextual Prioritization & Remediation
1. Analyst authenticates (`POST /api/v1/auth/login`, planned) and selects an `Organization` and `Engagement`.
2. Overview loads top urgent findings and KPIs from persisted DuckDB calculations.
3. Analyst filters/sorts unified CVE and manual pentest findings; selects a finding whose priority rose (`rank_movement > 0`) despite moderate CVSS.
4. Detail panel shows Stage 2a `p_key_lgbm`, Stage 2b multipliers (`criticality_multiplier`, `chain_multiplier`, `credential_multiplier`), NetworkX attack path to a crown-jewel asset, SHAP drivers, and deterministic SSVC `Act` decision.
5. Analyst optionally runs a read-only what-if simulation (`GET /findings/{id}/simulate`), requests local LLM narration, and updates `remediation_status` (`remediation_records`).

### Workflow 2: Administrator API Key Configuration, Validation & Rotation (`Implemented Backend + UI Slice`)
1. Admin opens **Data Sources → API Keys & External Provider Configuration** (`ProviderCredentialsSection`).
2. UI calls `GET /api/v1/admin/providers`; backend verifies `role == "admin"` and returns masked previews (`****9f2a`) only.
3. Admin opens **Configure** or **Rotate**, optionally tests an unsaved candidate key via `POST /api/v1/admin/providers/{id}/test`, and saves (`PUT .../credential` or `POST .../rotate`).
4. Backend validates format, encrypts secret with `FernetSecretCipher`, increments `key_version`, scrubs logs via `SecretRedactingFilter`, and records a secret-free row in `credential_audit_events`.
5. Admin can revoke compromised keys (`DELETE .../credential`), wiping ciphertext and blocking runtime fallback immediately.

---

## 6. Non-Functional Requirements

| Category | Requirement | Source / Baseline |
|---|---|---|
| **Privacy & Data Residency** | All client findings, assets, and credentials remain on-premise; hosted LLMs disabled unless `LLM_ALLOW_EXTERNAL=true`. | `project_overview.md` §2, `config.py` |
| **Security & Zero Secret Leakage** | Raw secrets never appear in HTTP responses, React bundles, Git, or logs; passwords never stored in plaintext or sent to HIBP. | `config.py`, `crypto.py`, `.gitignore` |
| **Concurrency & Integrity** | DuckDB single-writer constraint enforced via serialized `workers/`; admin credential writes isolated in SQLite WAL (`CREDENTIALS_DB_PATH`). | `implementation_plan.md` §3, `store.py` |
| **Reliability & Graceful Degradation** | External feed outages, `429` rate limits, or offline Ollama/vLLM must degrade gracefully without crashing core prioritization or fabricating data. | `validator.py`, `project_overview.md` §6.8 |
| **Explainability & Reproducibility** | Stage 2b scores reproducible from `finding_score_breakdowns` + config version; SSVC reproducible from `inputs_json` + `rule_version`. | `db.sql`, `project_overview.md` §8 |
| **Accessibility & Responsiveness** | Keyboard navigation, focus rings, semantic HTML, desktop/tablet layouts, light/dark modes, non-color-only severity cues. | `project_overview.md` §5.2 |
| **Performance** | Dashboard/API response times and ingestion throughput must be benchmarked on documented hardware in Phase 13 (`tests/performance/`). | `implementation_plan.md` Phase 13 |

---

## 7. Frontend & UI/UX Requirements

### 7.1 Technology Stack & Architecture (`docs/folder_structure.md`, `frontend/package.json`)
- **Stack:** React 18, TypeScript (strict mode), Vite, Tailwind CSS, React Router, Axios, Lucide React; Recharts & React Flow (planned for Analytics & Attack Graph).
- **Feature-Sliced Structure:** `frontend/src/features/<domain>/` owns domain UI, hooks, API calls, and colocated tests; `frontend/src/components/` holds domain-agnostic primitives only; `frontend/src/lib/apiClient.ts` centralizes Axios (`VITE_API_BASE_URL`, 20s timeout, Bearer token header).

### 7.2 Visual Direction & Palette (`project_overview.md` §5)
- **Layout Shell:** Compact collapsible left navigation sidebar (11 sections: Overview, Findings, Engagements, Assets, Attack Graph, Risk Analytics, AI Explanations, Data Sources, ML Models, Reports, Settings), slim topbar (organization, environment, theme toggle, notifications, user profile), KPI card row, filter toolbar, ranked findings table, and contextual detail panel.
- **Enterprise Color Tokens:** Background `#F5F7FA`, Surface `#FFFFFF`, Text `#20242C`, Secondary `#64748B`, Sidebar `#F0F2F5`, Primary `#4263EB`, Critical `#DC5555`, High `#E9943A`, Medium `#D6A83E`, Low `#319B78` (plus corresponding soft tints and dark mode equivalents).
- **Routes (15):** `/login`, `/overview`, `/findings`, `/findings/:id`, `/engagements`, `/engagements/:id`, `/assets`, `/assets/:id`, `/attack-graph`, `/analytics`, `/explanations`, `/data-sources`, `/models`, `/reports`, `/settings`.

---

## 8. Backend & API Requirements

### 8.1 FastAPI Configuration (`backend/src/vulnprio/api/app.py` & `config.py`)
- **App Factory:** `create_app()` mounts `build_v1_router()` at `API_V1_PREFIX` (`/api/v1`), serves OpenAPI at `/api/v1/openapi.json` and Swagger at `/api/v1/docs`.
- **CORS Middleware:** Configured from `CORS_ORIGINS` (default `["http://localhost:5173"]`), allowing `GET`, `POST`, `PUT`, `DELETE`, `OPTIONS` and `Authorization`, `Content-Type` headers.
- **Log Redaction:** `configure_logging()` attaches `SecretRedactingFilter` initialized with `Settings.known_secret_values()` to the root logger.

### 8.2 API Endpoint Inventory

**Currently Implemented (`/api/v1`):**

| Method | Path | Auth | Purpose | Source |
|---|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Service liveness check | `api/v1/router.py` |
| `GET` | `/api/v1/admin/providers` | Admin JWT | List all 9 providers with masked previews & limits | `admin_router.py` |
| `GET` | `/api/v1/admin/providers/audit` | Admin JWT | List secret-free credential lifecycle events | `admin_router.py` |
| `GET` | `/api/v1/admin/providers/{provider_id}` | Admin JWT | Inspect single provider metadata | `admin_router.py` |
| `PUT` | `/api/v1/admin/providers/{provider_id}/credential` | Admin JWT | Store encrypted key and/or timeout/rate limits | `admin_router.py` |
| `POST` | `/api/v1/admin/providers/{provider_id}/rotate` | Admin JWT | Rotate credential & increment `key_version` | `admin_router.py` |
| `DELETE` | `/api/v1/admin/providers/{provider_id}/credential` | Admin JWT | Revoke & wipe stored credential | `admin_router.py` |
| `POST` | `/api/v1/admin/providers/{provider_id}/test` | Admin JWT | Probe provider (active or candidate key) | `admin_router.py` |

**Planned Endpoints (`project_overview.md` §10 & `implementation_plan.md` Phase 3+):**
- Core findings & engagement routes: `GET /findings`, `GET /findings/{id}`, `GET /findings/{id}/simulate`, `GET /findings/{id}/chain`, `GET /findings/{id}/similar`, `GET /engagements/{id}/overview`.
- Full CRUD & operational routes: Auth (`/auth/login`, `/auth/refresh`, `/auth/logout`), Users/Roles/Orgs, Engagements CRUD, Assets CRUD, Findings CRUD + CSV/JSON upload + remediation updates, Analytics, Data-source sync triggers, Model registry/metrics, On-demand LLM narration, Report exports, and Audit logs.
- **API Standards:** Pydantic request/response validation, server-side pagination/filtering/sorting, standardized JSON error envelopes, OpenAPI export to `contracts/openapi.json`.

---

## 9. Database Entities, Relationships & Storage Architecture (`db.sql`)

VulnPrio preserves a strict separation between the **Operational Store (PostgreSQL 15+, optional)**, the **Primary Analytical & Feature Store (DuckDB)**, and the **Isolated Secrets Store (SQLite WAL)** to prevent cross-purpose coupling and respect DuckDB's single-writer constraint.

```mermaid
erDiagram
    organizations ||--o{ organization_memberships : "has"
    users ||--o{ organization_memberships : "belongs_to"
    roles ||--o{ organization_memberships : "grants"
    users ||--o{ user_sessions : "owns"
    organizations ||--o{ audit_logs : "scopes"
    users ||--o{ audit_logs : "acts_in"

    engagements ||--o{ assets : "contains"
    engagements ||--o{ findings : "tracks"
    assets ||--o{ findings : "affected_by"
    data_sources ||--o{ ingestion_runs : "executes"
    ingestion_runs ||--o{ vulnerability_signals : "produces"
    model_versions ||--o{ model_evaluations : "evaluated_by"
    model_versions ||--o{ findings : "scores_stage2a"
    model_versions ||--o{ finding_shap_attributions : "explains"

    findings ||--|| finding_score_breakdowns : "explained_by"
    findings ||--o| finding_embeddings : "embedded_as"
    findings ||--o{ finding_taxonomy_mappings : "mapped_to"
    findings ||--o{ finding_shap_attributions : "has_shap"
    findings ||--|| ssvc_decisions : "decided_by"
    findings ||--o{ finding_llm_narrations : "narrated_by"
    findings ||--o{ remediation_records : "history"

    engagements ||--o{ attack_graph_nodes : "models"
    engagements ||--o{ attack_graph_edges : "connects"
    attack_graph_nodes ||--o{ attack_graph_edges : "source_target"
```

### 9.1 Part 1 — PostgreSQL Operational Store (`db.sql` lines 25–93, 6 tables)
- `roles` (`role_id`, `name`, `description`, `permissions` JSONB)
- `users` (`user_id`, `email`, `full_name`, `password_hash`, `is_active`, `last_login_at`)
- `organizations` (`organization_id`, `name`, `slug`, `is_active`)
- `organization_memberships` (`membership_id`, `organization_id` FK, `user_id` FK, `role_id` FK, unique `(organization_id, user_id)`)
- `user_sessions` (`session_id`, `user_id` FK, `refresh_token_hash`, `user_agent`, `ip_address`, `expires_at`, `revoked_at`)
- `audit_logs` (`audit_id`, `organization_id` FK, `user_id` FK, `action`, `resource_type`, `resource_id`, `details` JSONB, `ip_address`, `correlation_id`)

### 9.2 Part 2 — DuckDB Analytical & Feature Store (`db.sql` lines 96–477, 20 tables)
- **Migrations:** `schema_migrations` (`version`, `description`, `applied_at`).
- **Context:** `engagements` (`status` in `planned|active|completed|archived`; logical `organization_id`, `created_by`), `assets` (`environment`, `criticality_rating` 1–5, `is_crown_jewel`, `internet_exposed`, unique `(engagement_id, asset_identifier)`).
- **Ingestion & Credentials:** `data_sources`, `ingestion_runs`, `provider_credentials` (`encrypted_secret`, `secret_fingerprint`, `masked_preview`, `key_version`, `status`), `credential_audit_events`, `vulnerability_signals` (public CVE signals; `kev_flag`, `cvss_base_score` 0–10, `epss_score` 0–1, `source_timestamps_json`).
- **ML Registry:** `model_versions` (`feature_list_json`, `training_window_start/end`, `deployment_status`), `model_evaluations` (temporal folds & baseline comparisons).
- **Unified Findings & Scoring:** `findings` (`finding_type` in `cve|non_cve`, nullable public & context columns, separated `p_key_lgbm`, `context_score`, `final_rank_score`, `baseline_rank`, `final_rank`, `rank_movement`, `priority`, `remediation_status`), `finding_score_breakdowns` (`base_signal_source`, multipliers, `kev_override_applied`, `scoring_config_version`).
- **NLP & Graph:** `finding_embeddings` (`FLOAT[384]` for `all-MiniLM-L6-v2` cosine similarity), `finding_taxonomy_mappings` (`CWE`/`CAPEC`, confidence, `review_status`), `attack_graph_nodes`, `attack_graph_edges` (`is_inferred` flag).
- **Explainability & Workflow:** `finding_shap_attributions` (`unique (finding_id, model_version_id, feature_name)`), `ssvc_decisions` (`Act|Attend|Track`, `rule_version`, `inputs_json`), `finding_llm_narrations`, `remediation_records`.

---

## 10. API Key & Secrets Management Requirements

1. **Zero Frontend Exposure:** Secrets never live in `frontend/`, `frontend/.env.example`, or any HTTP response body. Only `masked_preview` (e.g., `****9f2a` or `********` for short keys) is returned.
2. **Environment & Encryption:** `Settings` loads `backend/.env` (git-ignored) using `SecretStr`. UI-configured keys are encrypted at rest via `FernetSecretCipher` (`MultiFernet` with 200k-iteration PBKDF2-HMAC-SHA256 from `SECRETS_MASTER_KEY`).
3. **Lifecycle Controls:** Support format validation (rejecting placeholders and control characters), live connection testing (`httpx` probe with timeouts & `SlidingWindowRateLimiter`), key rotation (`key_version + 1`), master-key rotation (`reencrypt_all()`), and immediate revocation (`status='revoked'`, ciphertext wiped, `.env` fallback blocked).
4. **Log Scrubbing:** `SecretRedactingFilter` scrubs registered secret values and credential headers (`Bearer`, `apiKey`, `hibp-api-key`, token prefixes) before log output.

---

## 11. Authentication, Authorization & Security Requirements

- **JWT & Session Security (`core/security.py` + planned `modules/auth/`):** Verify HS256 JWTs (`sub`, `role`, `exp`) using `JWT_SECRET_KEY`; hash passwords securely (never store raw passwords); support refresh-token hashing/revocation via `user_sessions`.
- **Server-Side RBAC:** Enforce `require_admin` on `/api/v1/admin/providers/*` (`401` on invalid/missing token, `403` on non-admin role); enforce organization and engagement scoping on all data endpoints.
- **Input & Upload Hardening:** Treat finding descriptions and imported reports as untrusted input; enforce upload content-type, size, and row limits; use parameterized SQL; apply strict CORS and XSS protections.

---

## 12. AI/ML, LightGBM, SHAP, NetworkX, SSVC & LLM Requirements

### 12.1 Stage 2a — Learned Public-Signal Re-Ranking (`engines/stage2a_ml/`)
- **Target & Inputs:** Predict point-in-time `kev_flag` (`key_flag`) from public CVE signals (`epss_score`, `cvss_base_score`, exploit availability, Metasploit presence/rank, PoC count, CWE/CVSS categoricals).
- **Strict Leakage Prevention:** Automated tests (`backend/tests/ml_integrity/`) must prove `kev_flag`, `asset_criticality`, credential exposure, and NetworkX graph features are excluded from Stage 2a training and inference.
- **Calibration & Evaluation:** Calibrate with isotonic regression (`p_key_lgbm`); evaluate via rolling-origin forward-chaining against `raw_cvss`, `raw_epss`, and `cvss_x_epss` on identical held-out folds.

### 12.2 Stage 2b — Deterministic Contextual Re-Ranking (`engines/stage2b_ranking/`)
- **Formula:** `context_score = base_signal × criticality_multiplier × chain_multiplier × credential_multiplier`, where `base_signal` selects `p_key_lgbm`, `epss_fallback`, or `cwe_prior` (non-CVE).
- **Override & Transparency:** KEV display override updates final priority/rank (`kev_override_applied = TRUE`) without overwriting `p_key_lgbm`; all components persist in `finding_score_breakdowns`.

### 12.3 NetworkX Attack Graph (`engines/graph/`)
- Build directed topology from confirmed `assets`, `findings`, credentials, and network links; compute `reachability_to_crown_jewel`, `enables_admin_takeover`, `blast_radius`, and `betweenness_centrality`; feed Stage 2b only.

### 12.4 SHAP, SSVC & Guarded LLM (`engines/explainability/`, `engines/llm/`)
- **SHAP:** `TreeExplainer` attributes Stage 2a `p_key_lgbm` only, linked to `model_version_id`.
- **SSVC:** Deterministic rule engine produces `Act` / `Attend` / `Track` from 4 decision points; neither LightGBM nor LLM may decide SSVC labels.
- **LLM Narration:** Optional local Ollama/vLLM adapter (`LLM_ENABLED=false`, `LLM_ALLOW_EXTERNAL=false` by default). Must sanitize/delimit untrusted finding text, pass only validated scores/SHAP/SSVC/graph facts, and have zero write path to scoring or KEV/SSVC tables.

---

## 13. Data Ingestion & Processing Requirements (`engines/ingestion/`, `engines/etl/`, `engines/nlp/`)

1. Implement one isolated adapter per source (NVD 2.0, EPSS, CISA KEV, CWE XML, Exploit-DB, Metasploit, PoC-in-GitHub, HIBP k-anonymity) with configured timeouts, rate limits, exponential backoff retries, and raw caching in `storage/raw/` & `storage/cache/`.
2. Serialize all DuckDB writes through `workers/` (`python -m vulnprio.workers.cli`).
3. Normalize CVE feeds (`vulnerability_signals`) and manual findings into `findings` with deterministic deduplication and per-feed `source_timestamps_json`.
4. Generate 384-d `all-MiniLM-L6-v2` embeddings (`finding_embeddings`) and CWE/CAPEC mapping suggestions (`finding_taxonomy_mappings`), requiring analyst review (`pending_review`) for uncertain mappings.

---

## 14. User Stories & Acceptance Criteria

- **US-01 (Security Analyst — Unified Prioritization):** *As a Security Analyst, I want CVE and manual pentest findings ranked in one engagement queue with rank-movement indicators so I can remediate the highest contextual risk first.*  
  **AC:** Unified table displays both `cve` and `non_cve` rows; unavailable signals render as `N/A` rather than `0`; selecting a row shows Stage 2a, Stage 2b multipliers, SHAP, and SSVC.
- **US-02 (Security Analyst — Attack-Chain Escalation & Simulation):** *As a Security Analyst, I want to inspect attack paths to crown-jewel assets and simulate higher asset criticality without saving changes.*  
  **AC:** React Flow renders NetworkX nodes/edges distinguishing `is_inferred`; `GET /findings/{id}/simulate` returns recalculated rank/score without modifying DuckDB rows.
- **US-03 (Penetration Tester — Manual Finding Import & Taxonomy Review):** *As a Pentester, I want to upload CSV/JSON pentest findings and review suggested CWE/CAPEC mappings.*  
  **AC:** Invalid files/rows return line-level validation errors; uncertain NLP mappings remain `pending_review` until confirmed.
- **US-04 (Administrator — Secure Provider Configuration):** *As an Administrator, I want to configure, test, rotate, and revoke threat-intel API keys securely from the dashboard.*  
  **AC:** Non-admin tokens receive `403`; stored secrets are encrypted at rest; API responses return `masked_preview` only; revoked keys block runtime retrieval immediately.
- **US-05 (ML Engineer — Leakage-Free Evaluation):** *As an ML Engineer, I want to train and evaluate calibrated Stage 2a LightGBM models using temporal folds without contextual leakage.*  
  **AC:** `tests/ml_integrity/` fails if `kev_flag` or context/graph columns appear in Stage 2a inputs; UI displays computed metrics alongside fold dates.

---

## 15. Testing & Deployment Requirements

- **Backend Unit, API & Security Suites (`backend/tests/`):** Secrets encryption/rotation/revocation, log redaction, RBAC (401/403), rate limiting, timeout/error handling, upload validation, DuckDB single-writer concurrency, SSVC determinism, and LLM prompt-injection resistance. *(11 secrets/RBAC tests currently passing.)*
- **ML Integrity Suite (`backend/tests/ml_integrity/`):** Stage 2a feature leakage checks, temporal forward-chaining validation, and isotonic calibration verification.
- **Frontend & E2E (`frontend/src/features/*`, `tests/e2e/`):** Component, accessibility, responsive, and Playwright E2E acceptance tests (`sign in → select engagement → inspect finding/chain/SHAP/SSVC → simulate → export`).
- **Deployment (`deployment/`, `docker-compose.yml`):** Multi-stage frontend image, lean `Dockerfile.api`, ML-enabled `Dockerfile.worker`, persistent Docker volumes mounted to `storage/` (`duckdb/`, `models/`, `raw/`, `cache/`), health checks, and optional Compose profiles for `postgres` and local `ollama`.

---

## 16. Identified Inconsistencies, Gaps & Open Requirements

The following discrepancies across the source files must be resolved during Phases 1–8 rather than assumed:

1. **Missing Legacy Prototype Code (`implementation_plan.md` vs. Repo):** `docs/project_overview.md` and `docs/implementation_plan.md` refer to preserving an existing `vulnprio` Python prototype and vanilla dashboard, yet no legacy code exists in this repository (`repository_audit.md`). All scoring constants and ingestion code must be built cleanly from spec.
2. **Unspecified Exact Stage 2b Constants & Priority Cutoffs (`project_overview.md` §8.2–8.3):** `project_overview.md` notes an approximate asset-criticality multiplier (`0.5×–2.0×`) and priority labels (`Critical`, `High`, `Medium`, `Low`), but exact numerical weights, CWE prior table, chain/credential multiplier formulas, and threshold cutoffs are not yet defined in `config.py`.
3. **API Route Versioning Alignment (`project_overview.md` §10 vs. `app.py`):** `project_overview.md` §10 lists unversioned paths (`/health`, `/findings`), while `config.py` and `app.py` mount endpoints under `/api/v1`. Decide whether to standardize solely on `/api/v1/*` or add root `/health` aliasing.
4. **Operational Store Disabled by Default (`backend/.env.example` vs. `db.sql`):** `POSTGRES_ENABLED=false` by default, so DuckDB stores logical `organization_id` and `user_id` strings without cross-DB foreign keys. Local single-tenant auth/default-org behavior when PostgreSQL is off must be specified before Phase 3/4.
5. **Secrets Store Engine Placement (`db.sql` vs. `store.py`):** `db.sql` lists `provider_credentials` and `credential_audit_events` inside Part 2 (DuckDB DDL), whereas `store.py` implements them in an isolated SQLite WAL database (`CREDENTIALS_DB_PATH`) to avoid DuckDB's single-writer lock. Reconcile `db.sql` sectioning when writing Phase 4 migrations.
6. **Provider vs. Data-Source Health Reconciliation (`data_sources` vs. `provider_credentials`):** `db.sql` tracks 8 ingestion feeds in `data_sources`, while `registry.py` tracks 9 providers (including `llm_openai_compat`). Phase 5/12 should define how feed ingestion status (`healthy`, `degraded`, `rate_limited`) merges with credential status (`active`, `revoked`, `invalid`).

---

## 17. Dependencies, Constraints, Assumptions & Future Enhancements

- **Dependencies:** Python `>=3.11` (`pydantic`, `pydantic-settings`, `cryptography`, `httpx`, `PyJWT`, `fastapi`, `duckdb`, `lightgbm`, `shap`, `networkx`, `sentence-transformers`), Node `22+` (`react`, `vite`, `tailwindcss`, `recharts`, `reactflow`).
- **Constraints:** DuckDB single-writer serialization; rate limits and terms of service on NVD, HIBP, GitHub, and Exploit-DB; on-premise privacy mandate.
- **Assumptions:** Demo/seed fixtures (`fixtures/demo/`, `fixtures/mock/`) will be sanitized and non-sensitive; administrators generate `JWT_SECRET_KEY` and `SECRETS_MASTER_KEY` before production startup.
- **Future Enhancements:** PDF executive report generation (post-CSV), historical risk-trend snapshots (once multi-run time-series data is persisted), optional PostgreSQL HA profile, and automated scheduled feed syncs via worker cron/scheduler.
