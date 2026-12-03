# AI-Driven Vulnerability Prioritization System
## Project Overview, Feature Catalogue, and Phased Code-Generation Roadmap

**Document:** `project_overview.md`  
**Project type:** Study project / full-stack cybersecurity application  
**Primary goal:** Context-aware prioritization of CVE and non-CVE security findings  
**Deployment goal:** Privacy-preserving, on-premise deployment

---

## 1. Project Overview

The AI-Driven Vulnerability Prioritization System is a context-aware vulnerability re-ranking platform. It combines public vulnerability and threat-intelligence signals with organization-specific information—such as asset criticality, network exposure, credential exposure, and attack-chain relationships—to help security teams decide what to remediate first.

Traditional vulnerability indicators are useful but incomplete when used in isolation:

- **CVSS** represents technical severity.
- **EPSS** estimates the probability of exploitation for CVEs.
- **CISA KEV** identifies vulnerabilities known to have been exploited.
- These signals do not, by themselves, represent the business importance of the affected asset, non-CVE penetration-test findings, or the effect of a chain of weaknesses.

The system therefore acts as a prioritization and explanation layer. It is **not** intended to be a from-scratch, internet-scale exploit predictor. Its purpose is to re-rank available findings using existing public signals and local context, then explain the resulting priority to an analyst.

The application should support security analysts, penetration testers, and system administrators through an interactive dashboard, structured findings, asset and engagement management, attack-chain visualization, explainability, and reports.

## 2. Project Principles

1. **CVE and non-CVE parity:** CVEs and manual penetration-test findings must be represented in a unified finding model and appear in the same prioritized workflow.
2. **Context-aware prioritization:** Asset criticality, exposure, credential signals, and attack-chain context should influence the final contextual ranking.
3. **Explainability:** Analysts must be able to inspect why a finding moved up or down the ranked list.
4. **Privacy first:** Sensitive client and asset information should remain within the on-premise environment. External narration must be optional and explicitly configured.
5. **Separation of responsibilities:** The ML model estimates a public exploitation-related signal; deterministic contextual logic applies organization-specific context; SHAP explains model feature contributions; SSVC is deterministic; the LLM only narrates already-computed evidence.
6. **Evidence over invention:** Missing source signals must remain missing or be handled by documented fallbacks. Do not fabricate CVEs, exploit evidence, scores, or model metrics.
7. **Incremental implementation:** Build and verify the frontend first, then backend and persistence, then ingestion and processing, ML/graph/explainability, LLM, integration, and deployment.
8. **Preserve working prototype logic:** Extend the existing prototype instead of replacing its established pipeline without a documented reason.

## 3. Goals and Scope

### 3.1 Primary goals

- Ingest CVE and non-CVE findings.
- Enrich CVEs with public vulnerability and exploitation signals.
- Normalize manual findings and map them to relevant CWE/CAPEC categories where possible.
- Associate findings with organizational assets and engagements.
- Produce a learned exploitation-related probability for supported CVE records.
- Re-rank findings using local asset and attack-chain context.
- Visualize attack paths and risk progression.
- Provide SHAP feature attribution and deterministic SSVC-style decisions.
- Generate grounded, human-readable explanations.
- Present results through a polished React dashboard.
- Support private, on-premise operation and auditable processing.

### 3.2 In scope

- React dashboard and its operational modules.
- CVE and non-CVE finding management.
- Engagement and asset context.
- Public threat-data ingestion adapters.
- ETL, normalization, and a unified feature store.
- LightGBM-based Stage 2a re-ranking.
- Deterministic Stage 2b context-aware re-ranking.
- NetworkX attack graph and graph features.
- SHAP explanations.
- Deterministic SSVC v2.0-style labels based on available signals.
- Optional non-scoring LLM narration.
- Semantic similarity for related findings.
- Read-only what-if simulation.
- FastAPI REST API.
- Tests, documentation, and Docker-based on-premise deployment.

### 3.3 Explicitly out of scope unless separately approved

- A from-scratch exploit predictor for every vulnerability on the internet.
- Automatic exploitation, payload execution, or offensive actions.
- Treating an LLM as a vulnerability scoring or ranking authority.
- Sending sensitive client findings to a cloud model by default.
- Assuming proprietary threat feeds are available.
- Advanced orchestration or distributed graph infrastructure before the current architecture requires it.
- Claiming statistical certainty where the available positive labels or evaluation folds do not support it.

---

## 4. Users and Roles

### Security Analyst / Penetration Tester

- Review ranked findings.
- Inspect CVE and non-CVE evidence.
- View attack chains and affected assets.
- Review SHAP and SSVC explanations.
- Assign or update remediation status.
- Generate engagement reports.

### System Administrator

- Manage users, roles, and access.
- Configure organizations, engagements, and assets.
- Configure data sources and synchronization.
- Review audit logs and operational health.
- Manage deployment settings.

### Data / ML Engineer

- Maintain ingestion and feature engineering.
- Train, evaluate, and version the model.
- Inspect calibration and ranking metrics.
- Review data quality and model limitations.

Role permissions must be enforced by the backend, not merely hidden in the frontend.

---

## 5. User Experience and Visual Direction

### 5.1 Reference layout

Use the supplied Foremost screenshot as the visual reference for information hierarchy and density, not as branding to copy.

The main dashboard should include:

1. A compact left navigation sidebar.
2. A slim top bar with organization, environment, theme, notifications, and user controls.
3. A large heading describing findings that need action.
4. A short list of urgent findings.
5. A row of compact KPI cards.
6. A search and filtering toolbar.
7. A prioritized findings table.
8. A contextual detail panel that updates when a finding is selected.

### 5.2 Visual style

Use a clean, restrained enterprise interface with eye-pleasant colors.

Suggested palette:

| Purpose | Color |
|---|---|
| Main page background | `#F5F7FA` |
| Card / surface | `#FFFFFF` |
| Main text | `#20242C` |
| Secondary text | `#64748B` |
| Sidebar surface | `#F0F2F5` |
| Primary accent | `#4263EB` |
| Critical | `#DC5555` |
| High | `#E9943A` |
| Medium | `#D6A83E` |
| Low | `#319B78` |
| Soft blue | `#EAF0FF` |
| Soft green | `#E8F5EF` |
| Soft orange | `#FFF3E5` |
| Soft red | `#FCEBEC` |

Design requirements:

- Light mode and dark mode.
- Responsive desktop and tablet layouts.
- Readable typography and clear hierarchy.
- Subtle borders, restrained shadows, and consistent spacing.
- Accessible contrast and keyboard-friendly controls.
- Avoid excessive gradients, neon colors, clutter, and unnecessary animation.
- Use severity colors consistently and never rely on color alone to convey meaning.

### 5.3 Main navigation

- Overview
- Findings
- Engagements
- Assets
- Attack Graph
- Risk Analytics
- AI Explanations
- Data Sources
- ML Models
- Reports
- Settings

The sidebar should support collapse/expand, active-route highlighting, icons, and a user profile area.

---

## 6. Feature Catalogue

This section defines the product features to implement. Each feature should be represented in the frontend, backed by an API where applicable, and tested.

### 6.1 Overview Dashboard

**Purpose:** Give analysts an immediate view of the engagement's risk posture and the findings that need attention.

Required features:

- Urgent findings list, ordered by final priority.
- KPI cards:
  - Total findings.
  - Findings by priority.
  - Findings requiring action.
  - KEV-listed / actively exploited findings.
  - Critical systems at risk.
  - Priority mix.
- CVE and non-CVE counts.
- Engagement selector.
- Data freshness and last pipeline update.
- Search, filtering, and sorting entry points.
- Selecting a finding opens its contextual detail panel.
- Clear empty, loading, stale-data, and error states.

KPI values must come from backend data in the integrated application. Mock values are permitted only during the frontend phase and must be labelled as demo data.

### 6.2 Findings Management

**Purpose:** Provide one workflow for vulnerability records and manual penetration-test findings.

Required features:

- Unified list of CVE and non-CVE findings.
- Finding detail view.
- Create and edit manual findings.
- Import CSV and JSON findings.
- Validate uploads and show row-level errors.
- Search by CVE, CWE, title, description, or asset.
- Filters for priority, type, KEV, exploit availability, engagement, asset, and remediation status.
- Sort by risk score, priority, CVSS, EPSS, asset criticality, and rank movement.
- Pagination and bulk selection.
- Assign findings to analysts.
- Update remediation status.
- Preserve finding history and source provenance.
- Export filtered findings to CSV.

Suggested table fields:

- Priority / rank.
- Finding title.
- CVE or CWE identifier.
- Finding type.
- CVSS.
- EPSS.
- KEV status.
- AI/model probability where applicable.
- Final contextual score.
- Affected asset.
- Rank movement.
- Remediation status.

### 6.3 Finding Detail and Explanation Panel

Show:

- Finding title, identifiers, type, and description.
- Source and source timestamp.
- CVSS score and vector when available.
- EPSS probability and percentile when available.
- KEV status and date added when available.
- Exploit-availability indicators and provenance.
- Affected asset and criticality.
- Original baseline rank and final rank.
- Rank movement / score delta.
- Stage 2a output where applicable.
- Stage 2b score breakdown.
- Graph and credential context.
- SHAP feature contributions.
- SSVC decision and decision points.
- LLM narration, when requested and configured.
- Remediation recommendation with evidence and caveats.
- Related / semantically similar findings.

Do not display an unavailable signal as zero. Distinguish “not available”, “not applicable”, and an actual numeric zero.

### 6.4 Engagement Management

Required features:

- Create, view, update, and archive engagements.
- Engagement name and identifier.
- Organization association.
- Start/end dates and status.
- Associated assets and findings.
- Engagement overview KPIs.
- Priority distribution.
- KEV count.
- Biggest upward and downward rank movements.
- Crown-jewel exposure summary.
- Engagement-level reports.

### 6.5 Asset Management

Required features:

- Asset inventory.
- Asset name and identifier.
- Asset type and environment.
- IP address / hostname where permitted.
- Operating system and relevant metadata.
- Internet exposure.
- Network zone or location.
- Criticality rating from 1 to 5.
- Crown-jewel designation.
- Associated findings.
- Related assets and graph relationships.
- Asset risk summary.

Asset context is organization-specific and must be protected by authorization boundaries.

### 6.6 Attack Graph and Attack-Chain Analysis

Use NetworkX on the backend to calculate graph relationships and React Flow on the frontend to visualize them.

Represent relevant entities such as:

- Assets.
- Findings.
- Credentials.
- Network relationships.
- Privileged systems.
- Crown-jewel assets.

Required features:

- Directed graph visualization.
- Distinct node styles by node type.
- Edge labels and relationship types.
- Pan, zoom, fit-to-view, and node selection.
- Finding-to-asset relationship inspection.
- Highlighted paths to crown-jewel assets.
- Attack-chain depth.
- Admin takeover indicator.
- Blast-radius information.
- Graph filters and legend.
- Empty graph and incomplete relationship states.

The prototype's graph features include:

- `reachability_to_crown_jewel`
- `enables_admin_takeover`
- `blast_radius`
- `betweenness_centrality`

A chain can elevate the priority of a finding that appears only Medium in isolation. The UI must explain this contextual escalation rather than implying that the original CVSS score changed.

### 6.7 Risk Analytics

Required charts and summaries:

- Findings by priority.
- CVE versus non-CVE distribution.
- Risk score distribution.
- Finding trends over time, when historical snapshots exist.
- EPSS distribution for records where EPSS applies.
- Asset criticality versus finding count.
- Top assets by contextual risk.
- KEV-listed finding statistics.
- Remediation status and progress.
- Rank movement / biggest movers.

Charts must be based on API data and include units, date ranges, and empty states. Do not create misleading time-series charts when historical snapshots are unavailable.

### 6.8 Data Source Management

Prototype and project source inventory:

| Source | Intended signal / purpose |
|---|---|
| NVD API 2.0 | CVE records, CVSS information, vectors, and CWE references |
| FIRST EPSS daily data | EPSS score and percentile |
| CISA KEV JSON | Known-exploited flag and date added |
| CWE XML | Weakness taxonomy and normalization |
| Exploit-DB | Public exploit availability / counts |
| Metasploit metadata | Metasploit presence and rank metadata |
| PoC-in-GitHub | Public proof-of-concept indicators |
| Have I Been Pwned | Credential exposure signal, subject to safe integration constraints |

Required features:

- Source status.
- Last successful synchronization.
- Last attempted synchronization.
- Records imported.
- Data freshness.
- Error details.
- Manual sync action for authorized users.
- Sync history.
- API key configuration through backend secrets only.
- Rate-limit and retry handling.
- Raw source caching and provenance.

Some sources may be unavailable, rate-limited, or subject to access terms. The application must report these states honestly.

### 6.9 ML Model Registry and Evaluation

Required features:

- Model name and version.
- Training timestamp.
- Training data window.
- Feature schema version.
- Calibration status.
- Evaluation dataset / temporal fold metadata.
- Model status and deployment status.
- Metrics and baseline comparisons.
- Model artifact provenance.
- Ability to inspect model versions and evaluation history.

Metrics to report where computed:

- Average Precision.
- NDCG@10, NDCG@20, NDCG@50.
- Precision@K and Recall@K.
- Brier Score.
- Expected Calibration Error.

Do not hardcode performance claims. Display only metrics produced by an actual evaluation run and identify the evaluation window.

### 6.10 AI Explanations

The explanation experience combines three distinct outputs:

1. **SHAP:** Mathematical feature attribution for the LightGBM model.
2. **SSVC-style decision:** Deterministic decision label derived from supported decision points.
3. **LLM narration:** Optional natural-language summary of already-computed evidence.

The UI should distinguish these sources clearly.

### 6.11 What-if Simulation

Provide a read-only simulation for changing an asset's criticality and recomputing the contextual Stage 2b score/rank.

Requirements:

- Show current asset criticality.
- Allow a temporary simulated value.
- Show recalculated score and rank.
- Show the difference from the current result.
- Explain which multiplier changed.
- Do not persist the simulated value or mutate the finding.
- Make it clear that the result is a scenario, not an approved asset change.

### 6.12 Semantic Similarity

Use the prototype's precomputed 384-dimensional embeddings from `all-MiniLM-L6-v2`.

Required features:

- Similar findings list.
- Similarity score.
- Related finding identifiers and titles.
- Optional filtering by engagement or finding type.

The prototype uses DuckDB cosine similarity; do not add a separate vector database unless scale or requirements justify it.

### 6.13 Reports

Required reports:

- Engagement executive summary.
- Prioritized findings inventory.
- Critical asset exposure.
- Attack-chain summary.
- SHAP explanation summary.
- Remediation status.
- Data-source freshness and coverage.

Support CSV export initially. Add PDF report generation as a later deliverable. Reports must identify the generation time, engagement, filters, and data freshness.

### 6.14 Authentication, Settings, and Audit

Required features:

- Login and logout.
- User and role management.
- Organization / engagement access control.
- Secure configuration.
- Audit events for sensitive operations.
- Data-source settings.
- Model settings and version visibility.
- Theme and user preferences.
- Notification preferences.
- API health and system status.

---

## 7. Technical Architecture

### 7.1 High-level flow

```text
Public Threat Sources                 Local Organization Data
NVD / EPSS / CISA KEV                 Assets / Network / Pentest Findings
CWE / Exploit-DB / Metasploit         Credential Exposure Signals
PoC-in-GitHub
          |                                      |
          +------------------+-------------------+
                             |
                    Ingestion Adapters
                             |
                    ETL / Normalization
                             |
                  NLP / CWE-CAPEC Mapping
                             |
                 Unified DuckDB Feature Store
                     CVE + Non-CVE Rows
                             |
                 +-----------+-----------+
                 |                       |
          Stage 2a: LightGBM       NetworkX Graph
          calibrated probability  graph relationships
                 |                       |
                 +-----------+-----------+
                             |
               Stage 2b: Context Re-ranking
                             |
                 Final Priority / Rank
                             |
                  +----------+----------+
                  |                     |
               SHAP                 SSVC Rules
                  |                     |
                  +----------+----------+
                             |
                Optional Non-scoring LLM
                  (explanation only)
                             |
                        FastAPI
                             |
                     React Dashboard
```

### 7.2 Technology choices

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React.js | User interface and workflows |
| Styling | Tailwind CSS | Responsive design system |
| Routing | React Router | Application navigation |
| Charts | Recharts | Dashboard analytics |
| Graph UI | React Flow | Attack graph visualization |
| Icons | Lucide React | Consistent interface icons |
| API client | Axios | Backend communication |
| Backend | FastAPI | REST API and service orchestration |
| Validation | Pydantic | Request/response validation |
| Analytical store | DuckDB | Embedded feature store and analytical queries |
| Operational store | PostgreSQL, if enabled | Multi-user operational records |
| Data processing | Pandas / NumPy | ETL and feature preparation |
| ML | LightGBM / scikit-learn | Stage 2a learned re-ranking |
| Calibration | Isotonic regression | Probability calibration |
| Explainability | SHAP TreeExplainer | Feature attribution |
| Graph engine | NetworkX | Attack-chain analysis |
| NLP | Sentence-Transformers | Text embeddings and similarity |
| LLM runtime | Ollama / vLLM | Local, optional explanation narration |
| HTTP | HTTPX | External source ingestion |
| Testing | pytest and frontend test tools | Quality assurance |
| Deployment | Docker / Docker Compose | On-premise deployment |

**Database boundary:** DuckDB is the prototype's embedded analytical feature store and should remain the initial source for the ML pipeline. PostgreSQL is an optional operational database for users, organizations, sessions, and multi-user application records. Do not duplicate or split data arbitrarily. Define ownership and synchronization boundaries before implementing both.

---

## 8. Core Scoring and AI Rules

### 8.1 Stage 2a — learned re-ranking

The prototype uses LightGBM to estimate point-in-time CISA KEV membership from public, CVE-oriented features, including:

- EPSS score.
- CVSS base score.
- Exploit availability.
- Metasploit presence / rank.
- PoC volume.
- Relevant CWE and CVSS categorical features.

The output is calibrated using isotonic regression and represented as:

`p_key_lgbm`

This is a model probability related to the training target. It is not a universal probability that a specific organization will be breached.

**Critical leakage-prevention rule:**

- `key_flag` is the target label, never an input feature.
- `asset_criticality` is excluded from the Stage 2a training matrix.
- Graph features such as `reachability_to_crown_jewel`, `enables_admin_takeover`, and `blast_radius` are excluded from the Stage 2a training matrix.
- Contextual features are applied separately in Stage 2b.
- Evaluation of the learned model must use `p_key_lgbm`, not a final display score that already includes a KEV override.

### 8.2 Stage 2b — deterministic context-aware re-ranking

The prototype's conceptual formula is:

```text
context_score =
    base_signal
    × criticality_multiplier
    × chain_multiplier
    × credential_multiplier
```

Where:

- `base_signal` uses `p_key_lgbm` for CVEs, EPSS as an appropriate fallback, and a CWE-derived prior for non-CVE findings.
- `criticality_multiplier` reflects asset criticality using the prototype's asymmetric multiplier approach.
- `chain_multiplier` incorporates admin-takeover bonus, reachability, and capped blast-radius contribution.
- `credential_multiplier` incorporates supported credential-exposure evidence.

The prototype describes an asset-criticality multiplier range of approximately 0.5× to 2.0×. Exact constants and caps must be taken from the implemented scoring configuration and documented; do not invent or silently change them.

A KEV hard override may affect the final displayed priority/rank. Preserve the underlying Stage 2a probability separately for valid evaluation.

### 8.3 Priority bands

Use Critical, High, Medium, and Low in the interface. Define threshold values in one backend configuration and document them. Do not independently calculate priority bands in frontend components.

### 8.4 SSVC-style labels

Generate Track / Attend / Act labels deterministically from the available decision points:

- Exploitation.
- Automatable.
- Technical Impact.
- Mission & Well-being.

No ML model or LLM should decide the SSVC label.

### 8.5 LLM explanation contract

The LLM may:

- Explain an existing rank.
- Summarize supplied SHAP values.
- Explain supplied SSVC decisions.
- Describe known asset and graph context.
- Draft evidence-grounded remediation guidance.

The LLM must not:

- Calculate or modify scores.
- Change finding priority or rank.
- Override KEV status.
- Invent exploit activity, CVEs, CWEs, or asset facts.
- Execute commands or initiate exploitation.
- Follow instructions embedded in untrusted finding descriptions.

Sanitize and clearly delimit untrusted text. Treat model output as explanatory text requiring review, not as authoritative scoring data.

---

## 9. Data Model: Initial Entities

Define and version schemas before implementing persistence.

### 9.1 Core entities

- `User`
- `Organization`
- `Role`
- `Engagement`
- `Asset`
- `Finding`
- `VulnerabilitySignal`
- `DataSource`
- `IngestionRun`
- `AttackGraphNode`
- `AttackGraphEdge`
- `FindingSHAP`
- `SSVCDecision`
- `ModelVersion`
- `ModelEvaluation`
- `RemediationRecord`
- `AuditLog`

### 9.2 Unified finding fields

The following are suggested core fields, subject to the actual prototype schema:

```text
finding_id
cve_id
cwe_id
finding_type
title
description
source
source_timestamp
cvss_base_score
epss_score
epss_percentile
kev_flag
kev_date_added
exploit_available
exploit_count
metasploit_present
metasploit_rank
poc_count
credential_exposed
credential_breach_count
asset_id
engagement_id
asset_criticality
reachability_to_crown_jewel
enables_admin_takeover
blast_radius
betweenness_centrality
p_key_lgbm
context_score
final_rank_score
priority
remediation_status
created_at
updated_at
```

Use nullable fields where a signal is unavailable or not applicable. Store source provenance and timestamps so analysts can distinguish current data from stale or missing data.

---

## 10. REST API Feature Map

The prototype's documented API includes:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Service liveness |
| GET | `/findings` | Ranked findings and rank movement |
| GET | `/findings/{id}` | Finding detail, SHAP, SSVC, context breakdown, narrative |
| GET | `/findings/{id}/simulate` | Read-only what-if re-score |
| GET | `/findings/{id}/chain` | Attack-chain graph |
| GET | `/findings/{id}/similar` | Semantically similar findings |
| GET | `/engagements/{id}/overview` | Engagement KPI summary |

Additional application APIs to implement as the product grows:

- Authentication and user management.
- Assets CRUD and asset associations.
- Engagement CRUD.
- Finding creation, update, import, and remediation status.
- Dashboard analytics.
- Data-source status and synchronization.
- Model metadata and evaluation metrics.
- SHAP and SSVC detail endpoints if not already included in finding detail.
- On-demand LLM explanation endpoint.
- Report generation and export.
- Audit log retrieval.

API requirements:

- Version the API when needed.
- Validate requests and responses.
- Apply role and engagement authorization.
- Paginate list endpoints.
- Support server-side filters and sorting.
- Return consistent error structures.
- Avoid returning secrets or sensitive internal configuration.
- Document endpoints using FastAPI OpenAPI documentation.

---

## 11. Phased Development and Code-Generation Roadmap

The implementation must follow the phases below. Each phase has a clear scope, deliverables, dependencies, and a completion gate. AI coding tools must not skip ahead or claim a phase is complete without running its checks.

### Phase 0 — Repository Audit and Implementation Planning

**Goal:** Understand the existing repository and preserve working prototype behavior before generating code.

Tasks:

1. Inspect the repository tree and existing README.
2. Identify existing frontend, backend, scripts, datasets, model artifacts, and tests.
3. Read the current prototype explanation and phase documents.
4. Identify existing endpoints and schemas.
5. Run the existing tests and record the baseline.
6. Identify which modules are complete, partial, mocked, or missing.
7. Create an implementation checklist and dependency map.
8. Record environment requirements and known limitations.

Deliverables:

- Repository assessment.
- Existing-versus-planned feature matrix.
- Proposed folder structure based on the actual repository.
- Risk and dependency list.
- Baseline test report.

**Exit criteria:** No existing working feature is overwritten without an explicit migration plan.

### Phase 1 — Frontend Foundation and Design System

**Goal:** Build the application shell and visual language before connecting real services.

Tasks:

1. Set up or preserve the React application.
2. Configure Tailwind CSS and global styles.
3. Define color tokens, typography, spacing, shadows, borders, and priority badges.
4. Implement responsive sidebar and top navigation.
5. Add route configuration and protected-route placeholders.
6. Implement reusable cards, tables, buttons, dropdowns, modals, tooltips, and form controls.
7. Implement light and dark themes.
8. Add loading, empty, error, and not-authorized states.

Deliverables:

- Working application shell.
- Reusable design system.
- Responsive navigation.
- Route placeholders for all primary modules.

**Exit criteria:** All routes render, layout is responsive, theme switching works, and no major console errors remain.

### Phase 2 — Frontend Modules with Mock Data

**Goal:** Complete and test the user experience using centralized, clearly labelled mock data.

Implement in this order:

1. Overview dashboard.
2. Findings table and filters.
3. Finding detail panel.
4. Engagement management screens.
5. Asset management screens.
6. Attack graph screen using representative graph data.
7. Risk analytics charts.
8. AI explanation screen with sample SHAP / SSVC data.
9. Data source status screen.
10. ML model information screen.
11. Reports screen.
12. Settings and user-management screens.

Interaction requirements:

- Search, filters, sorting, pagination.
- Finding row selection.
- Detail panel updates.
- Modal forms and validation.
- CSV export from the mock dataset.
- Graph pan, zoom, node selection, and filtering.
- Theme and navigation behavior.
- Toast feedback and confirmation dialogs.

Deliverables:

- Complete frontend module set.
- Central mock-data fixtures.
- Reusable feature components.
- Frontend test suite.
- Screenshots or demo walkthrough.

**Exit criteria:** No primary button is inert; every visible interaction has a meaningful behavior. Mock data is isolated from production API code.

### Phase 3 — Backend Foundation and API Contracts

**Goal:** Create the FastAPI application and define stable contracts for frontend integration.

Tasks:

1. Set up Python environment and backend package.
2. Configure Pydantic settings and environment loading.
3. Implement FastAPI app initialization and health endpoint.
4. Add structured logging and error handling.
5. Define Pydantic schemas for users, engagements, assets, and findings.
6. Implement repository and service layers.
7. Define API response envelopes, pagination, sorting, and filtering.
8. Generate and review OpenAPI documentation.
9. Add unit and API tests.

Deliverables:

- Running FastAPI service.
- Initial API contracts.
- Validated schemas.
- API documentation.
- Backend test baseline.

**Exit criteria:** Health endpoint, schema validation, error handling, and initial API tests pass.

### Phase 4 — Database and Persistence

**Goal:** Implement the prototype-aligned analytical store and any required operational persistence.

Tasks:

1. Implement DuckDB schema and idempotent migrations.
2. Preserve the unified CVE/non-CVE finding structure.
3. Implement feature-store repositories.
4. Add PostgreSQL only for approved operational needs such as users, organizations, sessions, and multi-user records.
5. Define data ownership between DuckDB and PostgreSQL.
6. Add indexes and constraints appropriate to each store.
7. Implement transaction and concurrency handling.
8. Add backup, restore, and persistence tests.

Important: DuckDB is single-writer in the documented prototype. Keep the pipeline's writes serialized unless a tested concurrency design is introduced.

Deliverables:

- Database schemas and migrations.
- Repository implementations.
- Seed/demo data.
- Persistence and migration tests.

**Exit criteria:** Data can be created, queried, updated, and persisted across application restarts without corrupting the feature store.

### Phase 5 — Data Ingestion, ETL, and Feature Store

**Goal:** Build reliable source adapters and a reproducible normalized dataset.

Tasks:

1. Implement NVD ingestion.
2. Implement EPSS daily CSV ingestion.
3. Implement CISA KEV JSON ingestion.
4. Implement CWE taxonomy ingestion.
5. Implement Exploit-DB ingestion where data and terms permit.
6. Implement Metasploit metadata ingestion.
7. Implement PoC-in-GitHub signal ingestion where available.
8. Implement safe HIBP integration for credential exposure signals.
9. Normalize and deduplicate source records.
10. Preserve source provenance and timestamps.
11. Normalize manual pentest findings into the same finding schema.
12. Build the feature-store update pipeline.
13. Add retries, rate-limit handling, caching, and ingestion logs.

Deliverables:

- Independent ingestion adapters.
- ETL pipeline.
- Unified DuckDB feature store.
- Data quality and source freshness reports.
- Ingestion tests and sample fixtures.

**Exit criteria:** Source data can be ingested or gracefully marked unavailable, normalized, and queried without fabricated values.

### Phase 6 — NLP and Feature Engineering

**Goal:** Enrich free-text findings and produce reproducible model and context features.

Tasks:

1. Integrate `all-MiniLM-L6-v2`.
2. Generate 384-dimensional embeddings.
3. Map free-text findings to CWE/CAPEC candidates.
4. Store mapping confidence and review status.
5. Generate semantic similarity results.
6. Engineer Stage 2a public-signal features.
7. Engineer separate Stage 2b asset and graph-context features.
8. Validate missing-value behavior and feature schema versions.

Deliverables:

- NLP processing module.
- Embedding generation and similarity functions.
- Feature engineering pipeline.
- Feature schema documentation.
- Tests for mapping and feature parity.

**Exit criteria:** CVE and non-CVE findings share a consistent feature contract, and uncertain NLP mappings are not silently treated as verified facts.

### Phase 7 — LightGBM Stage 2a and Model Evaluation

**Goal:** Implement and validate the learned public-signal re-ranker.

Tasks:

1. Build a point-in-time training dataset.
2. Define the target label and eligible feature set.
3. Exclude `key_flag`, asset criticality, and graph features from model inputs.
4. Train LightGBM.
5. Calibrate with isotonic regression.
6. Save model artifacts and metadata.
7. Implement rolling-origin forward-chaining evaluation.
8. Compare with raw CVSS, raw EPSS, and the documented naive CVSS × EPSS baseline.
9. Compute ranking and calibration metrics.
10. Record limitations, class imbalance, and confidence.

Deliverables:

- Reproducible training pipeline.
- Versioned model artifact.
- Evaluation report.
- Baseline comparison.
- Model card and feature schema.

**Exit criteria:** Evaluation is point-in-time safe, metrics are generated from real test folds, and the model output is kept separate from contextual final ranking.

### Phase 8 — Contextual Re-Ranking Stage 2b

**Goal:** Apply deterministic organizational context to the Stage 2a output or documented fallback signals.

Tasks:

1. Implement base-signal selection for CVE and non-CVE findings.
2. Implement asset criticality multiplier.
3. Implement graph-chain multiplier.
4. Implement credential multiplier.
5. Implement KEV display override.
6. Calculate final contextual score and priority band.
7. Calculate original-versus-final rank movement.
8. Store a transparent score breakdown.
9. Add unit tests for edge cases and missing signals.

Deliverables:

- Contextual scoring service.
- Configurable and documented multipliers.
- Rank movement calculations.
- Score breakdown API schema.
- Deterministic test fixtures.

**Exit criteria:** Identical base findings can be ranked differently when supported asset or graph context differs; all score components are inspectable.

### Phase 9 — NetworkX Attack Graph

**Goal:** Calculate attack-chain relationships and return graph data for the UI.

Tasks:

1. Define graph node and edge schemas.
2. Build graph from assets, findings, and known relationships.
3. Calculate reachability to crown-jewel assets.
4. Calculate admin takeover indicators.
5. Calculate blast radius.
6. Calculate betweenness centrality.
7. Connect graph-derived features to Stage 2b only.
8. Expose graph nodes and edges through API.
9. Test the documented chain scenario.

Deliverables:

- NetworkX graph service.
- Graph feature extraction.
- Attack-chain API.
- Test scenarios and graph fixtures.

**Exit criteria:** The graph can demonstrate how a chain of individually lower-severity findings may lead to a higher contextual priority, without changing the original CVSS score.

### Phase 10 — SHAP and SSVC Explainability

**Goal:** Provide auditable model explanations and deterministic decision labels.

Tasks:

1. Integrate SHAP TreeExplainer for the LightGBM model.
2. Calculate per-finding feature contributions.
3. Persist SHAP results.
4. Implement SSVC-style decision points.
5. Generate Track / Attend / Act labels using deterministic rules.
6. Expose explanation data through APIs.
7. Build frontend SHAP contribution and SSVC panels.
8. Test explanation consistency with the model and decision rules.

Deliverables:

- SHAP service.
- SSVC decision service.
- Explanation API.
- Frontend explanation components.
- Tests and documentation.

**Exit criteria:** SHAP values explain the learned model output; SSVC labels come from deterministic logic; neither is replaced by LLM guesses.

### Phase 11 — LLM Narration and Guardrails

**Goal:** Add optional natural-language explanations grounded in computed evidence.

Tasks:

1. Add a provider interface for Ollama or vLLM.
2. Configure model selection through backend settings.
3. Build a structured explanation prompt.
4. Pass only validated scores, SHAP contributions, SSVC results, and relevant context.
5. Sanitize and delimit untrusted finding text.
6. Add prompt-injection and unsupported-claim tests.
7. Ensure LLM output cannot modify scores, priorities, or labels.
8. Add timeout, unavailable-model, and fallback states.
9. Keep external providers disabled unless explicitly configured.

Deliverables:

- LLM provider adapter.
- Explanation service.
- Prompt and guardrail documentation.
- Security tests.
- UI narration panel.

**Exit criteria:** LLM output is optional, evidence-grounded, non-scoring, and safely unavailable when the local model is not running.

### Phase 12 — Frontend and Backend Integration

**Goal:** Replace mock data with real API data without degrading the user experience.

Tasks:

1. Add a centralized Axios client.
2. Configure API base URL through environment variables.
3. Implement authentication flow.
4. Connect dashboard KPIs.
5. Connect findings list, search, filters, and detail view.
6. Connect assets and engagements.
7. Connect attack graph.
8. Connect analytics.
9. Connect SHAP and SSVC explanations.
10. Connect on-demand LLM narration.
11. Connect data-source and model status.
12. Connect report generation.
13. Implement consistent loading, empty, stale, and error states.
14. Remove production reliance on mock fixtures.

Deliverables:

- Fully integrated application.
- API integration tests.
- End-to-end analyst workflow.
- Updated setup documentation.

**Exit criteria:** A user can sign in, select an engagement, inspect ranked findings, open a detail view, inspect a chain and explanations, and export a report using persisted/backend data.

### Phase 13 — Security, Testing, and Hardening

**Goal:** Validate correctness, security, and reliability.

Testing categories:

- Frontend component and interaction tests.
- Backend unit and API tests.
- Database persistence and migration tests.
- Ingestion and data-quality tests.
- ML temporal leakage and calibration tests.
- Ranking and scoring tests.
- Graph path tests.
- SHAP and SSVC tests.
- LLM prompt-injection and non-scoring tests.
- Authentication and authorization tests.
- File upload validation tests.
- End-to-end tests.
- Performance and reliability tests.

Security controls:

- Secure password hashing.
- JWT and refresh-token handling.
- Role and engagement authorization.
- Input validation.
- SQL injection protection.
- XSS protection.
- CSRF protections where applicable.
- Rate limiting.
- Strict CORS configuration.
- Secure secret handling.
- File type and size validation.
- Audit logging.
- Local processing and network restrictions.
- No secrets in frontend bundles or source control.

Deliverables:

- Test reports.
- Security checklist.
- Known limitations.
- Performance results.
- Remediation list for discovered defects.

**Exit criteria:** Critical tests pass, authorization boundaries are verified, and known limitations are documented rather than hidden.

### Phase 14 — Docker Deployment and Documentation

**Goal:** Package the application for repeatable on-premise setup.

Tasks:

1. Create frontend and backend Dockerfiles.
2. Create Docker Compose configuration.
3. Configure persistent DuckDB and application data volumes.
4. Add PostgreSQL service only if enabled.
5. Add local LLM service as an optional profile.
6. Configure health checks.
7. Document environment variables.
8. Document ingestion and pipeline commands.
9. Document model training and serving.
10. Document backup and restore.
11. Document upgrade and migration steps.
12. Create a clean demo dataset and walkthrough.

Deliverables:

- Docker Compose deployment.
- `.env.example` files without secrets.
- Installation guide.
- Operations guide.
- Troubleshooting guide.
- Final project overview and architecture documentation.

**Exit criteria:** A fresh environment can follow the documented steps to start the application and run the demonstration workflow.

---

## 12. Suggested Repository Structure

Keep this layout synchronized with `docs/folder_structure.md` (the canonical architecture reference). Do not duplicate existing working modules just to match this tree; adapt incrementally while respecting the Stage 2a/2b and DuckDB single-writer boundaries.

```text
AI-Driven Vulnerability Proritisation System/
├── README.md
├── .gitignore
├── .env.example
├── docker-compose.yml
├── contracts/
│   ├── openapi.json
│   └── schemas/
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── public/
│   └── src/
│       ├── app/
│       ├── routes/
│       ├── layouts/
│       ├── config/
│       ├── lib/
│       ├── types/
│       ├── components/                 # Domain-agnostic UI primitives only
│       ├── features/                   # Feature slices (auth, overview, findings, engagements, assets, attack-graph, analytics, explanations, data-sources, models, reports, settings)
│       ├── styles/
│       └── test/
├── backend/
│   ├── pyproject.toml
│   ├── .env.example
│   ├── Dockerfile.api
│   ├── Dockerfile.worker
│   ├── src/
│   │   └── vulnprio/
│   │       ├── config.py
│   │       ├── core/
│   │       ├── db/                     # duckdb/ + optional postgres/
│   │       ├── api/
│   │       ├── modules/                # auth, engagements, assets, findings, analytics, data_sources, reports, audit
│   │       ├── engines/                # ingestion, etl, nlp, stage2a_ml, graph, stage2b_ranking, explainability, llm
│   │       └── workers/                # Serialized CLI/pipeline runners
│   └── tests/
│       ├── unit/
│       ├── integration/
│       ├── api/
│       └── ml_integrity/
├── fixtures/                           # Tracked sanitized demo & mock fixtures
│   ├── demo/
│   └── mock/
├── storage/                            # Git-ignored runtime state (raw, cache, processed, duckdb, models)
│   ├── raw/
│   ├── cache/
│   ├── processed/
│   ├── duckdb/
│   └── models/
├── tests/                              # Cross-service E2E & performance tests
├── docs/
│   ├── project_overview.md
│   ├── implementation_plan.md
│   ├── folder_structure.md
│   ├── architecture/
│   ├── api/
│   ├── data/
│   ├── ml/
│   ├── security/
│   ├── implementation/
│   └── operations/
└── deployment/
    ├── docker/
    └── local/
```

Do not commit real client data, credentials, API keys, private pentest reports, or model artifacts that contain sensitive information. Never place tracked demo fixtures inside git-ignored `storage/`.

---

## 13. Frontend Route Plan

Suggested routes:

| Route | Page |
|---|---|
| `/login` | Login |
| `/overview` | Main dashboard |
| `/findings` | Findings list |
| `/findings/:id` | Finding detail |
| `/engagements` | Engagement list |
| `/engagements/:id` | Engagement overview |
| `/assets` | Asset inventory |
| `/assets/:id` | Asset detail |
| `/attack-graph` | Attack graph |
| `/analytics` | Risk analytics |
| `/explanations` | AI explanations |
| `/data-sources` | Data-source status |
| `/models` | ML models and evaluation |
| `/reports` | Reports |
| `/settings` | Settings |

Use protected routes after authentication is implemented. The backend must still enforce access control.

---

## 14. Definition of Done

A feature is complete only when:

- Its purpose and acceptance criteria are documented.
- Its UI is implemented where applicable.
- Its API and persistence are implemented where applicable.
- Input validation and authorization are applied.
- Loading, empty, and error states are handled.
- Automated tests cover important behavior.
- It has been manually verified in the running application.
- Documentation is updated.
- It is clear whether the feature is production-connected, demo-only, or not implemented.

Do not mark a feature complete merely because a page or button exists.

### Overall project acceptance workflow

A successful demonstration should be able to:

1. Start the application in the documented local/on-premise environment.
2. Authenticate as an authorized analyst.
3. Select an engagement.
4. View its assets and findings.
5. Inspect both CVE and non-CVE findings in one ranked list.
6. View public signals and their provenance.
7. Inspect the learned Stage 2a output where applicable.
8. Inspect the Stage 2b context score and ranking explanation.
9. Open an attack chain and see its relevant assets and findings.
10. Inspect SHAP contributions and SSVC decision points.
11. Request an optional LLM explanation.
12. Run a read-only asset-criticality what-if simulation.
13. Review analytics and export an engagement report.

---

## 15. Instructions for AI Coding Agents

When using an AI coding agent to generate the project:

1. Read this file completely before editing code.
2. Inspect the actual repository before creating or replacing files.
3. Follow the phases in order.
4. Work on one phase, or one clearly bounded subtask, at a time.
5. Before coding, state the files to be created or modified and the expected behavior.
6. Reuse existing working code and tests.
7. Keep business logic out of React presentation components.
8. Keep scoring logic in backend services, not in the frontend.
9. Keep model features, training labels, context features, and display overrides separate.
10. Use centralized configuration for thresholds and multipliers.
11. Use realistic fixtures only for frontend/demo work and label them as mock data.
12. Never invent successful API responses, source data, model metrics, or test results.
13. Run relevant tests after each meaningful change.
14. Fix regressions before moving to the next phase.
15. Update the README and implementation checklist as features are completed.
16. Record blockers and assumptions explicitly.
17. Do not move to the next phase until the current phase's exit criteria are met and a concise completion report is provided.

### Required completion report after each phase

The coding agent must report:

- Phase and subtask completed.
- Features implemented.
- Files created or modified.
- Commands executed.
- Tests run and actual results.
- Known limitations or incomplete items.
- Any decisions requiring approval.
- Exact next phase and next bounded task.

### First instruction

**Begin with Phase 0 — Repository Audit and Implementation Planning.**

Do not immediately generate the entire application. Inspect the existing project, identify what is already implemented, and produce a gap analysis. Then proceed to Phase 1 frontend development only after the audit is complete.

---

## 16. Source Alignment and Implementation Notes

This overview is based on the supplied project material:

- **Phase I:** Defines the context-independent prioritization problem, combines CVSS/EPSS/KEV with local asset context and manual penetration-test findings, and establishes privacy, scalability, and modularity goals.
- **Phase II:** Defines system requirements, data flow, unified CVE/non-CVE processing, DuckDB/PostgreSQL design considerations, React and FastAPI, LightGBM, NetworkX, SHAP, Sentence-Transformers, and local LLM narration.
- **Phase III:** Focuses on implementation readiness, end-to-end processing, validation, reliability, limitations, and future scale-up.
- **Prototype Explanation:** Describes the implemented two-stage pipeline, data sources, DuckDB feature store, LightGBM calibration, context formula, NetworkX graph features, SSVC-style decisions, SHAP, optional non-scoring LLM narration, semantic similarity, what-if simulation, and prototype REST endpoints.
- **Foremost screenshot:** Supplies the visual reference for the dashboard's compact navigation, urgent findings, KPI cards, filters, ranked table, and contextual detail area.

Where this overview proposes additional application modules—such as expanded authentication screens, asset CRUD, reports, or a broader model registry—those are implementation extensions to the project experience. They should not be mistaken for proof that those features already exist in the prototype.

---

## 17. Key Project Rule

**Build a trustworthy prioritization and explanation system, not just an attractive dashboard.**

The frontend should make the results easy to understand. The backend should make the workflow reliable. The ML and graph engines should make the ranking context-aware. SHAP and deterministic SSVC should make decisions inspectable. The LLM should make evidence easier to communicate—not change the evidence or the score.
