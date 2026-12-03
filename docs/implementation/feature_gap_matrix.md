# Feature Gap Matrix — VulnPrio

Status legend: `implemented` | `partial` | `mocked` | `not implemented` | `not verified`

| Phase | Capability | Target Location | Current Status | Notes |
|---|---|---|---|---|
| 0 | Repository audit, scalable structure, PRD, AGENTS, SKILLS & SQL schema | `docs/`, `db.sql`, `prd.md`, `AGENTS.md`, `SKILLS.md`, `ROADMAP.md` | **implemented** | Governance docs aligned; 26-table `db.sql` defined; directory tree scaffolded |
| 1 | Frontend shell, build config & design system | `frontend/src/{app,layouts,routes,components,styles}/` | **implemented** | Vite + Tailwind + theme provider + responsive `AppShell` + 15 routes + 16 UI primitives (`npm run test` & `vite build` pass) |
| 2 | Frontend modules with mock data | `frontend/src/features/*`, `fixtures/mock/` | **implemented** | All 12 feature slices + `fixtures/mock/vulnprioDemoData.json` + 10 Vitest tests passing |
| 3 | FastAPI foundation, RBAC & API contracts | `backend/src/vulnprio/{config.py,core/security.py,api/,modules/}` | **partial** | `config.py`, `app.py`, `v1/router.py` (`/health`), `security.py`, and `/admin/providers/*` implemented; domain CRUD & `contracts/openapi.json` pending |
| 4 | DuckDB, SQLite secrets & optional PostgreSQL persistence | `backend/src/vulnprio/db/`, `core/secrets/store.py` | **partial** | `EncryptedCredentialStore` (SQLite WAL) implemented; DuckDB & PostgreSQL runners/migrations pending |
| 5 | Ingestion, ETL & unified feature store | `backend/src/vulnprio/engines/{ingestion,etl}/`, `core/secrets/`, `workers/` | **partial** | `PROVIDER_CATALOG`, `SlidingWindowRateLimiter`, `ProviderConnectionValidator`, and `SecretsManagementService` implemented; source adapters & ETL pending |
| 6 | NLP embeddings & CWE/CAPEC mapping | `backend/src/vulnprio/engines/nlp/` | **not implemented** | Blocked by Phase 5 |
| 7 | Stage 2a LightGBM & calibration | `backend/src/vulnprio/engines/stage2a_ml/` | **not implemented** | Blocked by Phase 6 (can run parallel with Phase 9) |
| 8 | Stage 2b contextual re-ranking & what-if | `backend/src/vulnprio/engines/stage2b_ranking/` | **not implemented** | Blocked by Phases 6, 7, and 9 |
| 9 | NetworkX attack graph | `backend/src/vulnprio/engines/graph/` | **not implemented** | Blocked by Phases 4–6 (must finish before Phase 8) |
| 10 | SHAP & deterministic SSVC | `backend/src/vulnprio/engines/explainability/` | **not implemented** | Blocked by Phases 7–9 |
| 11 | Optional guarded LLM narration | `backend/src/vulnprio/engines/llm/` | **not implemented** | Blocked by Phase 10 |
| 12 | Frontend / Backend integration | `frontend/src/features/*` → `/api/v1` | **not implemented** | Blocked by Phases 2–11 |
| 13 | Security, ML integrity & acceptance tests | `backend/tests/`, `tests/e2e/` | **partial** | 11 secrets & admin-RBAC tests passing; ML integrity, DB, Vitest & E2E suites pending |
| 14 | Docker deployment & handover | `deployment/`, `docker-compose.yml` | **not implemented** | Blocked by Phase 13 |
