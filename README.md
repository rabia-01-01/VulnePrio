# AI-Driven Vulnerability Prioritization System (`VulnPrio`)

Context-aware prioritization and explanation platform for CVE and non-CVE security findings, designed for privacy-preserving, on-premise deployment.

## Documentation

- [Product Requirements Document (PRD)](prd.md)
- [Scalable Phase-by-Phase Roadmap](ROADMAP.md)
- [AI Coding Agent Instructions](AGENTS.md)
- [Technical Skills & Engineering Workflows](SKILLS.md)
- [Database Schema Specification (PostgreSQL + DuckDB)](db.sql)
- [Project Overview & Feature Catalogue](docs/project_overview.md)
- [Phased Implementation Plan](docs/implementation_plan.md)
- [Scalable Folder Structure & Boundary Rules](docs/folder_structure.md)
- [API Key & Secrets Management Guide](docs/security/api_keys_and_secrets.md)
- [Phase 0 Repository Audit](docs/implementation/repository_audit.md)
- [Feature Gap Matrix](docs/implementation/feature_gap_matrix.md)
- [Architectural Decisions](docs/implementation/decisions.md)

## Repository Layout Summary

- `frontend/` — Feature-sliced React + TypeScript + Tailwind CSS interface (Phases 1–2, integrated in Phase 12)
- `backend/` — FastAPI domain modules (`modules/`), isolated analytical/AI engines (`engines/`), persistence (`db/`), security/secrets (`core/`), and serialized batch runners (`workers/`)
- `contracts/` — Shared OpenAPI specification and canonical domain enums
- `fixtures/` — Tracked sanitized demo and mock fixtures
- `storage/` — Git-ignored runtime state (raw feeds, caches, DuckDB files, trained model artifacts)
- `docs/` — Specifications, audits, model cards, security docs, and runbooks
- `deployment/` — Docker and local/on-premise configuration
- `tests/` — Cross-service end-to-end and performance tests

## Current Status

- **Phase 0 (Governance, Structure, Schema & Secrets/RBAC Core):** Complete — `db.sql`, `prd.md`, `AGENTS.md`, `SKILLS.md`, `ROADMAP.md`, encrypted provider secrets (`core/secrets/*`), admin endpoints (`/api/v1/admin/providers/*`), and `frontend/src/features/data-sources/*` are implemented (`11/11` backend secrets/RBAC tests passing).
- **Next Step:** Begin **Phase 1 (Frontend Foundation and Design System)** in `frontend/` following [`ROADMAP.md`](ROADMAP.md) and [`AGENTS.md`](AGENTS.md).
