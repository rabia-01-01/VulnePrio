# Folder Structure — AI-Driven Vulnerability Prioritization System

This document defines the scalable repository architecture for **VulnPrio**. It enforces clear boundaries across the React frontend, FastAPI application modules, isolated analytical/ML engines, serialized batch workers, tracked demo fixtures, and git-ignored runtime storage.

Create implementation code inside each area only when its phase begins in [`docs/implementation_plan.md`](./implementation_plan.md).

```text
AI-Driven Vulnerability Proritisation System/
├── README.md                           # Project setup, quick start, and architecture links
├── prd.md                              # Detailed Product Requirements Document
├── ROADMAP.md                          # Scalable phase-by-phase engineering roadmap
├── AGENTS.md                           # Mandatory instructions for AI coding agents
├── SKILLS.md                           # Technical capability & workflow reference
├── db.sql                              # Canonical PostgreSQL (6) + DuckDB (20) schemas
├── .gitignore                          # Ignores storage/, .env, virtualenvs, node_modules, build output
├── .env.example                        # Safe root environment variable template
├── docker-compose.yml                  # Multi-service local/on-prem orchestration (Phase 14)
│
├── contracts/                          # Cross-service API and domain contracts
│   ├── openapi.json                    # Generated from FastAPI; source for frontend TypeScript types
│   └── schemas/                        # Shared canonical enums (priority bands, SSVC labels, finding types)
│
├── frontend/                           # Phase 1–2; API integration in Phase 12 (React + TypeScript + Tailwind)
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── .env.example
│   ├── public/
│   └── src/
│       ├── app/                        # App bootstrap, providers, global error boundary
│       ├── routes/                     # Route map, auth guards, lazy route loading
│       ├── layouts/                    # Main app shell (sidebar, topbar, breadcrumbs), auth layout
│       ├── config/                     # Env parsing, navigation config, theme tokens
│       ├── lib/                        # Configured Axios client, query client, shared formatters
│       ├── types/                      # Generated OpenAPI DTOs + shared frontend types
│       ├── components/                 # Domain-agnostic UI primitives ONLY (Button, Table, Modal, Card, Badge)
│       ├── features/                   # Self-contained vertical feature slices (UI + hooks + api + colocated tests)
│       │   ├── auth/
│       │   ├── overview/
│       │   ├── findings/
│       │   ├── engagements/
│       │   ├── assets/
│       │   ├── attack-graph/
│       │   ├── analytics/
│       │   ├── explanations/           # SHAP, SSVC, and optional LLM narration UI
│       │   ├── data-sources/
│       │   ├── models/
│       │   ├── reports/
│       │   └── settings/
│       ├── styles/                     # Global styles and Tailwind theme tokens
│       └── test/                       # Shared test utilities & MSW/mock adapters (excluded from prod runtime)
│
├── backend/                            # Phase 3 onward (Python src-layout package)
│   ├── pyproject.toml                  # Single source of truth for dependencies ([api], [ml], [nlp]), ruff, mypy, pytest
│   ├── .env.example                    # Safe backend configuration template
│   ├── Dockerfile.api                  # Lightweight FastAPI serving image
│   ├── Dockerfile.worker               # Ingestion / NLP / LightGBM training worker image
│   │
│   ├── src/
│   │   └── vulnprio/
│   │       ├── config.py               # Centralized Pydantic Settings, priority thresholds, Stage 2b multipliers
│   │       ├── core/                   # Logging, JWT/RBAC security (`security.py`), secrets management (`secrets/*`)
│   │       │
│   │       ├── db/                     # Persistence infrastructure
│   │       │   ├── duckdb/             # Connection manager, single-writer lock, versioned SQL migrations
│   │       │   └── postgres/           # Optional operational DB engine + Alembic migrations/
│   │       │
│   │       ├── api/                    # FastAPI app factory, middleware, dependencies, /v1 router registry
│   │       │   ├── app.py
│   │       │   ├── deps.py
│   │       │   └── v1/
│   │       │       └── router.py
│   │       │
│   │       ├── modules/                # Business domain slices (each owns router.py, schemas.py, service.py, repo.py)
│   │       │   ├── auth/
│   │       │   ├── engagements/
│   │       │   ├── assets/
│   │       │   ├── findings/
│   │       │   ├── analytics/
│   │       │   ├── data_sources/
│   │       │   ├── reports/
│   │       │   └── audit/
│   │       │
│   │       ├── engines/                # Isolated analytical/AI domains with strict import boundaries
│   │       │   ├── ingestion/          # Source adapters (NVD, EPSS, KEV, CWE, Exploit-DB, MSF, PoC, HIBP)
│   │       │   ├── etl/                # Normalization, deduplication, provenance tracking
│   │       │   ├── nlp/                # all-MiniLM-L6-v2 embeddings, CWE/CAPEC mapping, DuckDB cosine similarity
│   │       │   ├── stage2a_ml/         # Public features, LightGBM train/calibrate/eval/infer (NO context imports)
│   │       │   ├── graph/              # NetworkX directed graph & topological features
│   │       │   ├── stage2b_ranking/    # Deterministic context multipliers, KEV display override, what-if simulation
│   │       │   ├── explainability/     # SHAP TreeExplainer + deterministic SSVC rules
│   │       │   └── llm/                # Ollama/vLLM adapters, prompt templates, injection guardrails
│   │       │
│   │       └── workers/                # Cross-platform serialized CLI & batch pipeline runners (DuckDB writer boundary)
│   │           ├── cli.py              # Entrypoint: `python -m vulnprio.workers.cli <ingest|train|score|seed>`
│   │           ├── run_pipeline.py
│   │           └── train_model.py
│   │
│   └── tests/                          # Mirrors src/vulnprio layout
│       ├── unit/
│       ├── integration/
│       ├── api/
│       └── ml_integrity/               # Leakage checks (Stage 2a vs 2b) & temporal forward-chaining validation
│
├── fixtures/                           # TRACKED sanitized demo datasets & frontend/backend test fixtures
│   ├── demo/                           # Sanitized demo engagements, findings, assets, graph scenarios
│   └── mock/                           # Phase 2 frontend mock fixtures (never imported by production API paths)
│
├── storage/                            # GIT-IGNORED runtime state & Docker persistent volumes
│   ├── raw/                            # Downloaded external feeds
│   ├── cache/                          # Source/API response caches
│   ├── processed/                      # Normalized intermediate datasets
│   ├── duckdb/                         # Local DuckDB database file(s)
│   └── models/                         # Trained model binaries, calibrators, evaluation outputs
│
├── tests/                              # Cross-service end-to-end & performance tests
│   ├── e2e/
│   └── performance/
│
├── docs/
│   ├── project_overview.md             # Product requirements, scoring rules, and roadmap
│   ├── implementation_plan.md          # Phased execution plan and exit gates
│   ├── folder_structure.md             # Repository layout, boundaries, and ownership rules
│   ├── architecture/                   # System architecture, data flow, sequence diagrams
│   ├── api/                            # API contracts and usage
│   ├── data/                           # Data dictionary and source provenance
│   ├── ml/                             # Model cards, feature manifests, evaluation reports
│   ├── security/                       # Threat model and security controls
│   ├── implementation/                 # Phase 0 repository audit, feature gap matrix, ADRs
│   └── operations/                     # Setup, deployment, backup/restore, troubleshooting
│
└── deployment/
    ├── docker/                         # Compose overrides, nginx/reverse-proxy configs
    └── local/                          # Local/on-prem configuration examples
```

## Directory Ownership and Boundary Rules

| Directory | Owns | Must Not Contain |
|---|---|---|
| `frontend/src/components` | Domain-agnostic UI primitives (`Button`, `Modal`, `Table`) | Business logic, feature state, or risk scoring |
| `frontend/src/features/*` | Self-contained domain UI, feature hooks, API calls, colocated tests | Direct DB access, secrets, or independent priority-band math |
| `frontend/src/lib` & `config` | Axios client, query client, env parsing, design tokens | Feature-specific components or mock data |
| `contracts/` | Exported OpenAPI spec & canonical enums | Secrets or runtime environment config |
| `backend/src/vulnprio/api` | FastAPI app wiring, middleware, dependency injection | Scoring algorithms, SQL queries, or training loops |
| `backend/src/vulnprio/modules/*` | Domain HTTP routes, Pydantic DTOs, orchestration, repositories | Cross-domain private DB access or ML training logic |
| `backend/src/vulnprio/engines/stage2a_ml` | Public-signal features, LightGBM training, isotonic calibration, inference | `key_flag` as feature, `asset_criticality`, `graph`, or `stage2b_ranking` imports |
| `backend/src/vulnprio/engines/stage2b_ranking` | Deterministic contextual multipliers, KEV display override, what-if sim | LLM-generated scores or mutation of raw Stage 2a probabilities |
| `backend/src/vulnprio/engines/graph` | NetworkX graph construction & topological features | Frontend React Flow styling |
| `backend/src/vulnprio/engines/explainability` | SHAP `TreeExplainer` attributions & deterministic SSVC rules | LLM-assigned labels or scoring overrides |
| `backend/src/vulnprio/engines/llm` | Non-scoring, evidence-grounded narration & prompt guardrails | Authority to alter scores, ranks, KEV status, or SSVC labels |
| `backend/src/vulnprio/workers` | Serialized CLI/batch ingestion, ETL, and training jobs | FastAPI HTTP route handlers |
| `fixtures/` | Sanitized demo records and test fixtures | Real customer reports, secrets, or production runtime DBs |
| `storage/` | Local DuckDB files, raw feeds, caches, model binaries (git-ignored) | Tracked source code or hardcoded secrets |
| `docs/` | Architecture, audits, decisions, model cards, runbooks | Unverified claims presented as implemented facts |

## Dependency Direction Rules

1. **Unidirectional frontend imports:** `features/*` may import from `components/`, `lib/`, `config/`, and `types/`, but features must not cross-import internal components from another feature.
2. **Stage 2a leakage barrier:** `engines/stage2a_ml` must never import from `engines/graph`, `engines/stage2b_ranking`, or asset-context modules. Automated tests in `backend/tests/ml_integrity/` enforce this boundary.
3. **DuckDB single-writer isolation:** Only `workers/` and serialized write paths inside `db/duckdb/` acquire write locks; FastAPI read routes must never run long-running ingestion or training tasks inline.
4. **Tracked fixtures vs. runtime storage:** Never place git-tracked demo data inside git-ignored `storage/`. All committed sample/demo inputs live in `fixtures/`.

## Files Established Early

- `README.md`: project setup and developer quick start.
- `.gitignore`: ignores `storage/`, `.env`, databases, raw feeds, caches, model binaries, build output, virtual environments, and `node_modules/`.
- `.env.example` & `backend/.env.example`: safe variable names and placeholder values only.
- `docs/project_overview.md`, `docs/implementation_plan.md`, `docs/folder_structure.md`: aligned specification documents.
- `docs/implementation/repository_audit.md`, `feature_gap_matrix.md`, `decisions.md`: Phase 0 baseline records.
