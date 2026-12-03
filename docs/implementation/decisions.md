# Architectural Decisions Log

## ADR-001: Feature-Sliced Frontend Architecture (`frontend/src/features/`)
- **Context:** The initial layout scattered each product domain across `pages/`, `components/<domain>/`, `services/`, `hooks/`, `context/`, `state/`, and `tests/`.
- **Decision:** Group domain UI, feature hooks, API calls, and colocated tests under `frontend/src/features/<domain>/`, keeping `frontend/src/components/` strictly for domain-agnostic UI primitives.
- **Consequence:** Features can be added, refactored, or removed without touching 6+ global directories.

## ADR-002: Domain Modules vs. Isolated Analytical Engines (`backend/src/vulnprio/`)
- **Context:** A flat 19-folder `backend/app/` risks circular imports, Stage 2a/2b feature leakage, and heavy ML dependencies inside the API container.
- **Decision:** Separate HTTP domain CRUD (`modules/`) from isolated analytical packages (`engines/`) and serialized batch runners (`workers/`), using Python `src/` layout (`backend/src/vulnprio/`).
- **Consequence:** `engines/stage2a_ml/` cannot import `engines/graph/` or `engines/stage2b_ranking/`, and `Dockerfile.api` can stay lean while `Dockerfile.worker` runs heavy ingestion/NLP/training jobs.

## ADR-003: Separate Tracked `fixtures/` from Git-Ignored `storage/`
- **Context:** Placing `data/demo/` inside a git-ignored `data/` folder creates accidental `.gitignore` conflicts and risks mixing runtime DuckDB files with committed fixtures.
- **Decision:** Keep all committed demo/mock datasets in `fixtures/` and all git-ignored runtime state (raw feeds, caches, DuckDB databases, trained model binaries) in `storage/`.

## ADR-004: Cross-Service `contracts/` Directory
- **Context:** Priority bands (`Critical`, `High`, `Medium`, `Low`) and API shapes must never drift between Python and React.
- **Decision:** Store generated `openapi.json` and canonical schema/enum definitions in `contracts/` to drive TypeScript types in `frontend/src/types/`.
