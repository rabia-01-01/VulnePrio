# Phase 0 Repository Audit

**Audit Date:** 2026-12-01  
**Repository:** `AI-Driven Vulnerability Proritisation System`

## 1. Baseline Repository State

At the start of Phase 0, the repository contained only specification documents in `docs/`:

- `docs/project_overview.md`
- `docs/implementation_plan.md`
- `docs/folder_structure.md`

No prototype code (`src/vulnprio`, vanilla HTML/CSS/JS dashboard, `frontend/`, `backend/`, datasets, or model binaries) is present in this workspace. All product modules therefore start with status `not implemented`.

## 2. Structural Issues Identified and Resolved

1. **Documentation drift:** `folder_structure.md` and `project_overview.md` §12 showed root-level markdown files and differed on `ranking/`, `pyproject.toml`, `migrations/`, `Dockerfile` placement, and frontend domains. Both are now aligned.
2. **Frontend horizontal sprawl:** Replaced layer-only folders (`pages/`, `components/<domain>/`, `services/`, `hooks/`, `context/`, `state/`, `tests/`) with feature-sliced vertical modules under `frontend/src/features/` and domain-agnostic primitives in `frontend/src/components/`.
3. **Backend flat package coupling:** Replaced the 19-directory flat `backend/app/` layout with `backend/src/vulnprio/` separated into `api/`, `modules/`, `engines/`, `db/`, and `workers/`.
4. **Stage 2a/2b leakage prevention:** Isolated `engines/stage2a_ml/` from `engines/graph/` and `engines/stage2b_ranking/` with dedicated `backend/tests/ml_integrity/` enforcement.
5. **DuckDB single-writer risk:** Separated serialized batch ingestion/training into `vulnprio/workers/` and centralized DuckDB locking in `vulnprio/db/duckdb/`.
6. **Gitignore collision (`data/demo`):** Separated tracked sanitized demo/mock data into `fixtures/` and git-ignored runtime files into `storage/`.

## 3. Post-Audit Phase 0 Additions (Verified on Disk)

Following the initial audit, Phase 0 established the canonical specs (`prd.md`, `ROADMAP.md`, `AGENTS.md`, `SKILLS.md`, `db.sql`), root environment templates (`.gitignore`, `.env.example`), and the centralized API key & secrets management core (`backend/src/vulnprio/config.py`, `core/security.py`, `core/secrets/*`, `api/*`, `modules/data_sources/admin_*`, `frontend/src/features/data-sources/*`, with 11 passing backend tests). See `docs/implementation/feature_gap_matrix.md` and `ROADMAP.md` §1 for the current live status.

## 4. Next Step

Begin **Phase 1 — Frontend Foundation and Design System** inside `frontend/` using `ROADMAP.md` and `docs/folder_structure.md`.
