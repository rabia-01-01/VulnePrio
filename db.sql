-- ============================================================================
-- VulnPrio — Complete Database Schema Specification (db.sql)
-- Source specification: docs/project_overview.md (Sections 6, 7.2, 8, 9)
--                       docs/implementation_plan.md (Phase 4: Persistence)
--
-- Architecture Boundary:
--   PART 1 (PostgreSQL - Optional Operational Store):
--     Users, Roles, Organizations, Memberships, Sessions, Audit Logs.
--   PART 2 (DuckDB - Primary Analytical & Feature Store):
--     Engagements, Assets, Data Sources, Ingestion Runs, Public Signals,
--     Unified CVE/Non-CVE Findings, Embeddings (384-d), CWE/CAPEC Mappings,
--     Stage 2a ML Versions & Evaluations, Stage 2b Score Breakdowns,
--     Attack Graph Nodes & Edges, SHAP Attributions, SSVC Decisions,
--     Optional LLM Narrations, and Remediation History.
--
-- Non-Negotiable Rules Enforced by Schema:
--   1. Nullable signals stay NULL when unavailable/N/A (never silently zeroed).
--   2. Stage 2a model output (p_key_lgbm), Stage 2b context_score, KEV override,
--      and final_rank_score are stored in separate columns.
--   3. Cross-store links (organization_id, user_id) are stored as logical IDs
--      in DuckDB so DuckDB remains independent when PostgreSQL is disabled.
-- ============================================================================


-- ============================================================================
-- PART 1: OPERATIONAL STORE (PostgreSQL 15+)
-- Target module when implementing Phase 4: backend/src/vulnprio/db/postgres/
-- ============================================================================

CREATE TABLE IF NOT EXISTS roles (
    role_id         VARCHAR(36) PRIMARY KEY,
    name            VARCHAR(64) NOT NULL UNIQUE, -- e.g. 'analyst', 'pentester', 'admin', 'ml_engineer'
    description     TEXT,
    permissions     JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    user_id         VARCHAR(36) PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    full_name       VARCHAR(255) NOT NULL,
    password_hash   TEXT NOT NULL,               -- Never store raw passwords or send to HIBP
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organizations (
    organization_id VARCHAR(36) PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    slug            VARCHAR(128) NOT NULL UNIQUE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organization_memberships (
    membership_id   VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) NOT NULL REFERENCES organizations(organization_id) ON DELETE CASCADE,
    user_id         VARCHAR(36) NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    role_id         VARCHAR(36) NOT NULL REFERENCES roles(role_id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, user_id)
);

CREATE TABLE IF NOT EXISTS user_sessions (
    session_id          VARCHAR(36) PRIMARY KEY,
    user_id             VARCHAR(36) NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    refresh_token_hash  TEXT NOT NULL UNIQUE,
    user_agent          TEXT,
    ip_address          INET,
    expires_at          TIMESTAMPTZ NOT NULL,
    revoked_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    audit_id        VARCHAR(36) PRIMARY KEY,
    organization_id VARCHAR(36) REFERENCES organizations(organization_id) ON DELETE SET NULL,
    user_id         VARCHAR(36) REFERENCES users(user_id) ON DELETE SET NULL,
    action          VARCHAR(128) NOT NULL,       -- e.g. 'finding.import', 'sync.trigger', 'auth.login'
    resource_type   VARCHAR(64) NOT NULL,
    resource_id     VARCHAR(64),
    details         JSONB,
    ip_address      INET,
    correlation_id  VARCHAR(64),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pg_memberships_user ON organization_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_pg_sessions_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_pg_audit_org_time ON audit_logs(organization_id, created_at DESC);


-- ============================================================================
-- PART 2: ANALYTICAL & FEATURE STORE (DuckDB)
-- Target module when implementing Phase 4: backend/src/vulnprio/db/duckdb/
-- Note: DuckDB uses single-writer serialization via vulnprio/workers/ & db/duckdb/.
-- ============================================================================

CREATE TABLE IF NOT EXISTS schema_migrations (
    version         VARCHAR PRIMARY KEY,
    description     VARCHAR NOT NULL,
    applied_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2.1 Engagements & Assets (Organization Context)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS engagements (
    engagement_id   VARCHAR PRIMARY KEY,
    organization_id VARCHAR NOT NULL,            -- Logical ref to organizations.organization_id
    code            VARCHAR NOT NULL UNIQUE,
    name            VARCHAR NOT NULL,
    description     VARCHAR,
    status          VARCHAR NOT NULL CHECK (status IN ('planned', 'active', 'completed', 'archived')),
    start_date      DATE,
    end_date        DATE,
    created_by      VARCHAR,                     -- Logical ref to users.user_id
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assets (
    asset_id            VARCHAR PRIMARY KEY,
    organization_id     VARCHAR NOT NULL,        -- Logical ref to organizations.organization_id
    engagement_id       VARCHAR NOT NULL REFERENCES engagements(engagement_id),
    asset_identifier    VARCHAR NOT NULL,
    name                VARCHAR NOT NULL,
    asset_type          VARCHAR NOT NULL,        -- e.g. 'server', 'web_app', 'database', 'identity_provider'
    environment         VARCHAR NOT NULL CHECK (environment IN ('production', 'staging', 'development', 'lab', 'unknown')),
    ip_address          VARCHAR,
    hostname            VARCHAR,
    operating_system    VARCHAR,
    network_zone        VARCHAR,
    internet_exposed    BOOLEAN NOT NULL DEFAULT FALSE,
    criticality_rating  INTEGER NOT NULL CHECK (criticality_rating BETWEEN 1 AND 5),
    is_crown_jewel      BOOLEAN NOT NULL DEFAULT FALSE,
    metadata_json       JSON,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (engagement_id, asset_identifier)
);

-- ----------------------------------------------------------------------------
-- 2.2 Threat-Intelligence Data Sources & Ingestion Provenance
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS data_sources (
    source_id               VARCHAR PRIMARY KEY,
    source_name             VARCHAR NOT NULL UNIQUE, -- 'nvd', 'epss', 'cisa_kev', 'cwe', 'exploit_db', 'metasploit', 'poc_github', 'hibp'
    display_name            VARCHAR NOT NULL,
    is_enabled              BOOLEAN NOT NULL DEFAULT TRUE,
    status                  VARCHAR NOT NULL CHECK (status IN ('healthy', 'degraded', 'unavailable', 'rate_limited', 'never_synced')),
    last_successful_sync_at TIMESTAMP,
    last_attempted_sync_at  TIMESTAMP,
    records_imported        INTEGER DEFAULT 0,
    freshness_hours         DOUBLE,
    error_details           VARCHAR,
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ingestion_runs (
    ingestion_run_id    VARCHAR PRIMARY KEY,
    source_id           VARCHAR NOT NULL REFERENCES data_sources(source_id),
    status              VARCHAR NOT NULL CHECK (status IN ('running', 'succeeded', 'partial', 'failed')),
    source_version      VARCHAR,
    raw_cache_path      VARCHAR,
    records_processed   INTEGER NOT NULL DEFAULT 0,
    records_inserted    INTEGER NOT NULL DEFAULT 0,
    records_updated     INTEGER NOT NULL DEFAULT 0,
    started_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at         TIMESTAMP,
    error_message       VARCHAR
);

-- Encrypted provider credentials & lifecycle metadata (isolated in SQLite/WAL by default;
-- mirrors provider_credentials contract — plaintext secrets are NEVER stored)
CREATE TABLE IF NOT EXISTS provider_credentials (
    provider_id                 VARCHAR PRIMARY KEY,
    encrypted_secret            VARCHAR,
    secret_fingerprint          VARCHAR,
    masked_preview              VARCHAR,
    key_version                 INTEGER NOT NULL DEFAULT 0,
    status                      VARCHAR NOT NULL DEFAULT 'unconfigured'
                                CHECK (status IN ('active', 'revoked', 'invalid', 'unconfigured')),
    timeout_seconds             DOUBLE,
    rate_limit_requests         INTEGER,
    rate_limit_window_seconds   INTEGER,
    base_url_override           VARCHAR,
    allow_external_override     BOOLEAN,
    rotated_at                  TIMESTAMP,
    revoked_at                  TIMESTAMP,
    last_validated_at           TIMESTAMP,
    last_validation_ok          BOOLEAN,
    last_validation_error       VARCHAR,
    last_sync_at                TIMESTAMP,
    updated_by                  VARCHAR,
    updated_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS credential_audit_events (
    audit_id            BIGINT PRIMARY KEY,
    provider_id         VARCHAR NOT NULL,
    action              VARCHAR NOT NULL,
    actor               VARCHAR NOT NULL,
    key_version         INTEGER,
    secret_fingerprint  VARCHAR,
    detail              VARCHAR,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Public CVE-oriented threat-intelligence signals (Stage 2a eligible, no org context)
CREATE TABLE IF NOT EXISTS vulnerability_signals (
    cve_id                  VARCHAR PRIMARY KEY,
    cwe_id                  VARCHAR,
    description             VARCHAR,
    cvss_version            VARCHAR,
    cvss_base_score         DOUBLE CHECK (cvss_base_score IS NULL OR (cvss_base_score >= 0.0 AND cvss_base_score <= 10.0)),
    cvss_vector             VARCHAR,
    epss_score              DOUBLE CHECK (epss_score IS NULL OR (epss_score >= 0.0 AND epss_score <= 1.0)),
    epss_percentile         DOUBLE CHECK (epss_percentile IS NULL OR (epss_percentile >= 0.0 AND epss_percentile <= 1.0)),
    kev_flag                BOOLEAN,             -- Stage 2a target label (never an input feature)
    kev_date_added          DATE,
    exploit_available       BOOLEAN,
    exploit_count           INTEGER,
    metasploit_present      BOOLEAN,
    metasploit_rank         VARCHAR,
    poc_count               INTEGER,
    published_at            TIMESTAMP,
    last_modified_at        TIMESTAMP,
    source_timestamps_json  JSON,                -- Per-feed provenance timestamps
    ingestion_run_id        VARCHAR REFERENCES ingestion_runs(ingestion_run_id),
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2.3 ML Model Registry & Temporal Evaluation Metrics (Stage 2a)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS model_versions (
    model_version_id        VARCHAR PRIMARY KEY,
    model_name              VARCHAR NOT NULL,
    version                 VARCHAR NOT NULL,
    algorithm               VARCHAR NOT NULL DEFAULT 'lightgbm',
    calibration_method      VARCHAR DEFAULT 'isotonic_regression',
    is_calibrated           BOOLEAN NOT NULL DEFAULT FALSE,
    feature_schema_version  VARCHAR NOT NULL,
    training_window_start   DATE NOT NULL,
    training_window_end     DATE NOT NULL,
    feature_list_json       JSON NOT NULL,       -- Explicit Stage 2a public feature list (excludes key_flag & context)
    artifact_path           VARCHAR NOT NULL,
    deployment_status       VARCHAR NOT NULL CHECK (deployment_status IN ('candidate', 'active', 'retired', 'failed')),
    limitations_notes       VARCHAR,
    trained_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (model_name, version)
);

CREATE TABLE IF NOT EXISTS model_evaluations (
    evaluation_id       VARCHAR PRIMARY KEY,
    model_version_id    VARCHAR NOT NULL REFERENCES model_versions(model_version_id),
    fold_name           VARCHAR NOT NULL,        -- e.g. 'rolling_origin_2025_q4'
    eval_window_start   DATE NOT NULL,
    eval_window_end     DATE NOT NULL,
    comparison_target   VARCHAR NOT NULL,        -- 'p_key_lgbm', 'raw_cvss', 'raw_epss', 'cvss_x_epss'
    k_value             INTEGER,
    average_precision   DOUBLE,
    ndcg_at_10          DOUBLE,
    ndcg_at_20          DOUBLE,
    ndcg_at_50          DOUBLE,
    precision_at_k      DOUBLE,
    recall_at_k         DOUBLE,
    brier_score         DOUBLE,
    ece                 DOUBLE,
    evaluated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2.4 Unified CVE & Non-CVE Findings + Stage 2a/2b Outputs
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS findings (
    finding_id                  VARCHAR PRIMARY KEY,
    engagement_id               VARCHAR NOT NULL REFERENCES engagements(engagement_id),
    asset_id                    VARCHAR NOT NULL REFERENCES assets(asset_id),
    cve_id                      VARCHAR,         -- NULL for non-CVE manual pentest findings
    cwe_id                      VARCHAR,
    finding_type                VARCHAR NOT NULL CHECK (finding_type IN ('cve', 'non_cve')),
    title                       VARCHAR NOT NULL,
    description                 VARCHAR,
    source                      VARCHAR NOT NULL, -- e.g. 'nvd_scanner', 'manual_pentest', 'csv_import'
    source_timestamp            TIMESTAMP,

    -- Public / vulnerability signals (NULL when unavailable or N/A; never silently zeroed)
    cvss_base_score             DOUBLE CHECK (cvss_base_score IS NULL OR (cvss_base_score >= 0.0 AND cvss_base_score <= 10.0)),
    cvss_vector                 VARCHAR,
    epss_score                  DOUBLE CHECK (epss_score IS NULL OR (epss_score >= 0.0 AND epss_score <= 1.0)),
    epss_percentile             DOUBLE CHECK (epss_percentile IS NULL OR (epss_percentile >= 0.0 AND epss_percentile <= 1.0)),
    kev_flag                    BOOLEAN,
    kev_date_added              DATE,
    exploit_available           BOOLEAN,
    exploit_count               INTEGER,
    metasploit_present          BOOLEAN,
    metasploit_rank             VARCHAR,
    poc_count                   INTEGER,

    -- Local organizational & credential context (Stage 2b only)
    credential_exposed          BOOLEAN,
    credential_breach_count     INTEGER,
    asset_criticality           INTEGER CHECK (asset_criticality IS NULL OR (asset_criticality BETWEEN 1 AND 5)),
    reachability_to_crown_jewel BOOLEAN,
    enables_admin_takeover      BOOLEAN,
    blast_radius                INTEGER,
    betweenness_centrality      DOUBLE,

    -- Separated scoring outputs (Stage 2a vs Stage 2b vs final display)
    model_version_id            VARCHAR REFERENCES model_versions(model_version_id),
    p_key_lgbm                  DOUBLE CHECK (p_key_lgbm IS NULL OR (p_key_lgbm >= 0.0 AND p_key_lgbm <= 1.0)),
    context_score               DOUBLE,
    final_rank_score            DOUBLE,
    baseline_rank               INTEGER,
    final_rank                  INTEGER,
    rank_movement               INTEGER,         -- baseline_rank - final_rank (+ means moved up)
    priority                    VARCHAR CHECK (priority IS NULL OR priority IN ('Critical', 'High', 'Medium', 'Low')),

    -- Workflow & assignment
    remediation_status          VARCHAR NOT NULL DEFAULT 'open' CHECK (
                                    remediation_status IN ('open', 'in_progress', 'mitigated', 'resolved', 'accepted_risk', 'false_positive')
                                ),
    assigned_to_user_id         VARCHAR,         -- Logical ref to users.user_id
    created_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Stage 2b transparent score breakdown (reproducible from inputs + config version)
CREATE TABLE IF NOT EXISTS finding_score_breakdowns (
    breakdown_id            VARCHAR PRIMARY KEY,
    finding_id              VARCHAR NOT NULL UNIQUE REFERENCES findings(finding_id),
    base_signal_source      VARCHAR NOT NULL CHECK (base_signal_source IN ('p_key_lgbm', 'epss_fallback', 'cwe_prior')),
    base_signal_value       DOUBLE NOT NULL,
    criticality_multiplier  DOUBLE NOT NULL,
    chain_multiplier        DOUBLE NOT NULL,
    credential_multiplier   DOUBLE NOT NULL,
    kev_override_applied    BOOLEAN NOT NULL DEFAULT FALSE,
    scoring_config_version  VARCHAR NOT NULL,
    computed_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2.5 NLP Embeddings & CWE/CAPEC Taxonomy Mappings (Phase 6)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS finding_embeddings (
    finding_id          VARCHAR PRIMARY KEY REFERENCES findings(finding_id),
    embedding_model     VARCHAR NOT NULL DEFAULT 'all-MiniLM-L6-v2',
    embedding_version   VARCHAR NOT NULL,
    embedding           FLOAT[384] NOT NULL,     -- Used with DuckDB array_cosine_similarity()
    generated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS finding_taxonomy_mappings (
    mapping_id          VARCHAR PRIMARY KEY,
    finding_id          VARCHAR NOT NULL REFERENCES findings(finding_id),
    taxonomy_type       VARCHAR NOT NULL CHECK (taxonomy_type IN ('CWE', 'CAPEC')),
    taxonomy_id         VARCHAR NOT NULL,
    taxonomy_name       VARCHAR,
    similarity_score    DOUBLE NOT NULL,
    confidence_level    VARCHAR NOT NULL CHECK (confidence_level IN ('high', 'medium', 'low')),
    review_status       VARCHAR NOT NULL DEFAULT 'pending_review' CHECK (
                            review_status IN ('pending_review', 'confirmed', 'rejected')
                        ),
    reviewed_by_user_id VARCHAR,                 -- Logical ref to users.user_id
    reviewed_at         TIMESTAMP,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2.6 Attack Graph (NetworkX Nodes & Edges, Phase 9)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS attack_graph_nodes (
    node_id         VARCHAR PRIMARY KEY,
    engagement_id   VARCHAR NOT NULL REFERENCES engagements(engagement_id),
    node_type       VARCHAR NOT NULL CHECK (
                        node_type IN ('asset', 'finding', 'credential', 'privileged_system', 'crown_jewel', 'network_segment')
                    ),
    entity_id       VARCHAR,                     -- Linked asset_id or finding_id when applicable
    label           VARCHAR NOT NULL,
    is_crown_jewel  BOOLEAN NOT NULL DEFAULT FALSE,
    properties_json JSON,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attack_graph_edges (
    edge_id             VARCHAR PRIMARY KEY,
    engagement_id       VARCHAR NOT NULL REFERENCES engagements(engagement_id),
    source_node_id      VARCHAR NOT NULL REFERENCES attack_graph_nodes(node_id),
    target_node_id      VARCHAR NOT NULL REFERENCES attack_graph_nodes(node_id),
    relationship_type   VARCHAR NOT NULL,        -- e.g. 'EXPOSES', 'AFFECTS', 'ENABLES_ACCESS_TO', 'LEADS_TO'
    is_inferred         BOOLEAN NOT NULL DEFAULT FALSE,
    evidence_note       VARCHAR,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2.7 Explainability: SHAP, Deterministic SSVC, Optional LLM Narration
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS finding_shap_attributions (
    shap_id             VARCHAR PRIMARY KEY,
    finding_id          VARCHAR NOT NULL REFERENCES findings(finding_id),
    model_version_id    VARCHAR NOT NULL REFERENCES model_versions(model_version_id),
    feature_name        VARCHAR NOT NULL,
    feature_value       VARCHAR,                 -- Stored as text to preserve categorical/missing inputs cleanly
    shap_value          DOUBLE NOT NULL,
    base_value          DOUBLE,
    computed_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (finding_id, model_version_id, feature_name)
);

CREATE TABLE IF NOT EXISTS ssvc_decisions (
    ssvc_id             VARCHAR PRIMARY KEY,
    finding_id          VARCHAR NOT NULL UNIQUE REFERENCES findings(finding_id),
    exploitation        VARCHAR NOT NULL CHECK (exploitation IN ('active', 'poc', 'none', 'unknown')),
    automatable         VARCHAR NOT NULL CHECK (automatable IN ('yes', 'no', 'unknown')),
    technical_impact    VARCHAR NOT NULL CHECK (technical_impact IN ('total', 'partial', 'unknown')),
    mission_wellbeing   VARCHAR NOT NULL CHECK (mission_wellbeing IN ('high', 'medium', 'low', 'unknown')),
    decision_label      VARCHAR NOT NULL CHECK (decision_label IN ('Act', 'Attend', 'Track')),
    rule_version        VARCHAR NOT NULL,
    inputs_json         JSON NOT NULL,
    decided_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS finding_llm_narrations (
    narration_id    VARCHAR PRIMARY KEY,
    finding_id      VARCHAR NOT NULL REFERENCES findings(finding_id),
    provider        VARCHAR NOT NULL,            -- e.g. 'ollama', 'vllm'
    model_name      VARCHAR NOT NULL,
    prompt_version  VARCHAR NOT NULL,
    narration_text  VARCHAR NOT NULL,            -- Explanatory only; never mutates scores/ranks/KEV/SSVC
    generated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2.8 Remediation History
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS remediation_records (
    remediation_id      VARCHAR PRIMARY KEY,
    finding_id          VARCHAR NOT NULL REFERENCES findings(finding_id),
    previous_status     VARCHAR,
    new_status          VARCHAR NOT NULL CHECK (
                            new_status IN ('open', 'in_progress', 'mitigated', 'resolved', 'accepted_risk', 'false_positive')
                        ),
    assigned_to_user_id VARCHAR,                 -- Logical ref to users.user_id
    changed_by_user_id  VARCHAR,                 -- Logical ref to users.user_id
    comment             VARCHAR,
    evidence_note       VARCHAR,
    changed_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2.9 DuckDB Analytical Indexes
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_duck_assets_engagement ON assets(engagement_id);
CREATE INDEX IF NOT EXISTS idx_duck_findings_engagement ON findings(engagement_id);
CREATE INDEX IF NOT EXISTS idx_duck_findings_asset ON findings(asset_id);
CREATE INDEX IF NOT EXISTS idx_duck_findings_cve ON findings(cve_id);
CREATE INDEX IF NOT EXISTS idx_duck_findings_priority ON findings(priority);
CREATE INDEX IF NOT EXISTS idx_duck_findings_rank ON findings(final_rank_score);
CREATE INDEX IF NOT EXISTS idx_duck_shap_finding ON finding_shap_attributions(finding_id);
CREATE INDEX IF NOT EXISTS idx_duck_graph_nodes_eng ON attack_graph_nodes(engagement_id);
CREATE INDEX IF NOT EXISTS idx_duck_graph_edges_eng ON attack_graph_edges(engagement_id);
CREATE INDEX IF NOT EXISTS idx_duck_remediation_finding ON remediation_records(finding_id);
