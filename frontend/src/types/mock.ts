import type {
  FindingType,
  PriorityBand,
  RemediationStatus,
  SSVCDecisionLabel,
} from "../lib/formatters";

export interface MockEngagement {
  engagement_id: string;
  code: string;
  name: string;
  status: "planned" | "active" | "completed" | "archived";
  start_date: string;
  end_date: string;
  freshness_label: string;
}

export interface MockAsset {
  asset_id: string;
  engagement_id: string;
  asset_identifier: string;
  name: string;
  asset_type: string;
  environment: string;
  ip_address: string | null;
  hostname: string | null;
  operating_system: string | null;
  network_zone: string | null;
  internet_exposed: boolean;
  criticality_rating: number;
  is_crown_jewel: boolean;
}

export interface Stage2bBreakdown {
  base_signal_source: "p_key_lgbm" | "epss_fallback" | "cwe_prior";
  base_signal_value: number;
  criticality_multiplier: number;
  chain_multiplier: number;
  credential_multiplier: number;
  kev_override_applied: boolean;
  scoring_config_version: string;
}

export interface ShapAttribution {
  feature_name: string;
  feature_value: string;
  shap_value: number;
}

export interface SsvcDecision {
  exploitation: string;
  automatable: string;
  technical_impact: string;
  mission_wellbeing: string;
  decision_label: SSVCDecisionLabel;
  rule_version: string;
}

export interface WhatIfScenario {
  context_score: number;
  final_rank_score: number;
  simulated_rank: number;
  priority: PriorityBand;
}

export interface MockFinding {
  finding_id: string;
  engagement_id: string;
  asset_id: string;
  cve_id: string | null;
  cwe_id: string | null;
  finding_type: FindingType;
  title: string;
  description: string;
  source: string;
  source_timestamp: string;
  cvss_base_score: number | null;
  cvss_vector: string | null;
  epss_score: number | null;
  epss_percentile: number | null;
  kev_flag: boolean | null;
  kev_date_added: string | null;
  exploit_available: boolean | null;
  exploit_count: number | null;
  metasploit_present: boolean | null;
  metasploit_rank: string | null;
  poc_count: number | null;
  credential_exposed: boolean | null;
  credential_breach_count: number | null;
  reachability_to_crown_jewel: boolean;
  enables_admin_takeover: boolean;
  blast_radius: number;
  betweenness_centrality: number;
  p_key_lgbm: number | null;
  context_score: number | null;
  final_rank_score: number | null;
  baseline_rank: number;
  final_rank: number;
  rank_movement: number;
  priority: PriorityBand | null;
  remediation_status: RemediationStatus;
  assigned_to: string | null;
  breakdown: Stage2bBreakdown | null;
  shap_attributions: ShapAttribution[];
  ssvc: SsvcDecision | null;
  llm_narration: string | null;
  what_if_scenarios: Record<string, WhatIfScenario>;
  similar_ids: string[];
}

export interface MockGraphNode {
  id: string;
  label: string;
  node_type: "asset" | "finding" | "privileged_system" | "credential" | "crown_jewel";
  is_crown_jewel: boolean;
  x: number;
  y: number;
  entity_id: string;
}

export interface MockGraphEdge {
  id: string;
  source: string;
  target: string;
  relationship_type: string;
  is_inferred: boolean;
  on_crown_jewel_path: boolean;
}

export interface MockDataSource {
  source_id: string;
  display_name: string;
  status: "healthy" | "degraded" | "rate_limited" | "unavailable";
  last_sync_at: string | null;
  records_imported: number;
  freshness: string;
  error_details: string | null;
}

export interface MockModelComparison {
  target: string;
  average_precision: number;
  ndcg_at_10: number;
  ndcg_at_20: number;
  brier_score: number | null;
  ece: number | null;
}

export interface MockModelVersion {
  model_version_id: string;
  model_name: string;
  version: string;
  algorithm: string;
  calibration_status: string;
  feature_schema_version: string;
  training_window: string;
  eval_window: string;
  deployment_status: "active" | "retired";
  notes: string;
  comparisons: MockModelComparison[];
}

export interface MockReportTemplate {
  id: string;
  name: string;
  description: string;
}

export interface MockDataset {
  generated_at: string;
  organization: { organization_id: string; name: string };
  engagements: MockEngagement[];
  assets: MockAsset[];
  findings: MockFinding[];
  attack_graph: { nodes: MockGraphNode[]; edges: MockGraphEdge[] };
  data_sources: MockDataSource[];
  models: MockModelVersion[];
  report_templates: MockReportTemplate[];
}
