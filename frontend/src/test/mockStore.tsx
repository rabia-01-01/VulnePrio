import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import rawDemoData from "../../../fixtures/mock/vulnprioDemoData.json";
import type { RemediationStatus } from "../lib/formatters";
import type {
  MockAsset,
  MockDataset,
  MockDataSource,
  MockEngagement,
  MockFinding,
  MockGraphEdge,
  MockGraphNode,
  MockModelVersion,
  MockReportTemplate,
} from "../types/mock";

export type DemoRole = "admin" | "analyst" | "pentester" | "ml_engineer";

export interface NewFindingInput {
  engagement_id: string;
  asset_id: string;
  finding_type: "cve" | "non_cve";
  cve_id: string | null;
  cwe_id: string | null;
  title: string;
  description: string;
  cvss_base_score: number | null;
}

export interface ImportValidationResult {
  imported: number;
  errors: string[];
}

const INITIAL_DATASET = rawDemoData as MockDataset;

export function parseAndImportFindingsPayload(
  rawText: string,
  format: "json" | "csv",
  defaultEngagementId: string,
  defaultAssetId: string,
): { findings: MockFinding[]; errors: string[] } {
  const errors: string[] = [];
  const created: MockFinding[] = [];
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { findings: [], errors: ["Upload content is empty."] };
  }

  let rows: Array<Record<string, unknown>> = [];
  if (format === "json") {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) {
        return { findings: [], errors: ["JSON import must be an array of finding objects."] };
      }
      rows = parsed.filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null);
    } catch {
      return { findings: [], errors: ["Invalid JSON syntax."] };
    }
  } else {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return { findings: [], errors: ["CSV requires a header row and at least one data row."] };
    }
    const headers = lines[0].split(",").map((h) => h.trim());
    if (!headers.includes("title")) {
      return { findings: [], errors: ["CSV header must include a 'title' column."] };
    }
    for (let i = 1; i < lines.length; i += 1) {
      const cells = lines[i].split(",").map((c) => c.trim());
      const obj: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        obj[h] = cells[idx] ?? "";
      });
      rows.push(obj);
    }
  }

  rows.forEach((row, idx) => {
    const rowNum = idx + 1;
    const title = typeof row.title === "string" ? row.title.trim() : "";
    if (!title) {
      errors.push(`Row ${rowNum}: missing required 'title'.`);
      return;
    }
    const cve = typeof row.cve_id === "string" && row.cve_id.trim() ? row.cve_id.trim() : null;
    const cwe = typeof row.cwe_id === "string" && row.cwe_id.trim() ? row.cwe_id.trim() : null;
    const rawCvss = row.cvss_base_score;
    let cvss: number | null = null;
    if (rawCvss !== undefined && rawCvss !== null && rawCvss !== "") {
      const n = Number(rawCvss);
      if (Number.isNaN(n) || n < 0 || n > 10) {
        errors.push(`Row ${rowNum}: cvss_base_score must be between 0 and 10.`);
        return;
      }
      cvss = n;
    }

    created.push({
      finding_id: `FND-IMP-${Date.now()}-${rowNum}`,
      engagement_id: defaultEngagementId,
      asset_id: defaultAssetId,
      cve_id: cve,
      cwe_id: cwe,
      finding_type: cve ? "cve" : "non_cve",
      title,
      description: typeof row.description === "string" ? row.description : "Imported manual finding (demo mode).",
      source: `${format}_import`,
      source_timestamp: new Date().toISOString(),
      cvss_base_score: cvss,
      cvss_vector: null,
      epss_score: null,
      epss_percentile: null,
      kev_flag: null,
      kev_date_added: null,
      exploit_available: null,
      exploit_count: null,
      metasploit_present: null,
      metasploit_rank: null,
      poc_count: null,
      credential_exposed: null,
      credential_breach_count: null,
      reachability_to_crown_jewel: false,
      enables_admin_takeover: false,
      blast_radius: 0,
      betweenness_centrality: 0,
      p_key_lgbm: null,
      context_score: null,
      final_rank_score: null,
      baseline_rank: 99,
      final_rank: 99,
      rank_movement: 0,
      priority: null,
      remediation_status: "open",
      assigned_to: null,
      breakdown: null,
      shap_attributions: [],
      ssvc: null,
      llm_narration: null,
      what_if_scenarios: {},
      similar_ids: [],
    });
  });

  return { findings: created, errors };
}

interface MockDataContextValue {
  organizationName: string;
  demoRole: DemoRole;
  setDemoRole: (role: DemoRole) => void;
  demoUserEmail: string;
  setDemoUserEmail: (email: string) => void;
  engagements: MockEngagement[];
  activeEngagementId: string;
  setActiveEngagementId: (id: string) => void;
  assets: MockAsset[];
  findings: MockFinding[];
  graphNodes: MockGraphNode[];
  graphEdges: MockGraphEdge[];
  dataSources: MockDataSource[];
  models: MockModelVersion[];
  reportTemplates: MockReportTemplate[];
  createFinding: (input: NewFindingInput) => MockFinding;
  updateFindingStatus: (findingId: string, status: RemediationStatus) => void;
  bulkUpdateFindingStatus: (findingIds: string[], status: RemediationStatus) => void;
  importFindings: (rawText: string, format: "json" | "csv") => ImportValidationResult;
  upsertEngagement: (eng: Omit<MockEngagement, "freshness_label"> & { freshness_label?: string }) => void;
}

const MockDataContext = createContext<MockDataContextValue | null>(null);

export const MockDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [demoRole, setDemoRole] = useState<DemoRole>("admin");
  const [demoUserEmail, setDemoUserEmail] = useState("analyst@acme-demo.local");
  const [engagements, setEngagements] = useState<MockEngagement[]>(INITIAL_DATASET.engagements);
  const [activeEngagementId, setActiveEngagementId] = useState<string>("ALL");
  const [findings, setFindings] = useState<MockFinding[]>(INITIAL_DATASET.findings);

  const createFinding = useCallback((input: NewFindingInput): MockFinding => {
    const created: MockFinding = {
      finding_id: `FND-NEW-${findings.length + 1}`,
      engagement_id: input.engagement_id,
      asset_id: input.asset_id,
      cve_id: input.finding_type === "cve" ? input.cve_id : null,
      cwe_id: input.cwe_id,
      finding_type: input.finding_type,
      title: input.title,
      description: input.description,
      source: "manual_pentest",
      source_timestamp: new Date().toISOString(),
      cvss_base_score: input.cvss_base_score,
      cvss_vector: null,
      epss_score: null,
      epss_percentile: null,
      kev_flag: null,
      kev_date_added: null,
      exploit_available: null,
      exploit_count: null,
      metasploit_present: null,
      metasploit_rank: null,
      poc_count: null,
      credential_exposed: null,
      credential_breach_count: null,
      reachability_to_crown_jewel: false,
      enables_admin_takeover: false,
      blast_radius: 0,
      betweenness_centrality: 0,
      p_key_lgbm: null,
      context_score: null,
      final_rank_score: null,
      baseline_rank: findings.length + 1,
      final_rank: findings.length + 1,
      rank_movement: 0,
      priority: null,
      remediation_status: "open",
      assigned_to: null,
      breakdown: null,
      shap_attributions: [],
      ssvc: null,
      llm_narration: null,
      what_if_scenarios: {},
      similar_ids: [],
    };
    setFindings((prev) => [created, ...prev]);
    return created;
  }, [findings.length]);

  const updateFindingStatus = useCallback((findingId: string, status: RemediationStatus) => {
    setFindings((prev) =>
      prev.map((f) => (f.finding_id === findingId ? { ...f, remediation_status: status } : f)),
    );
  }, []);

  const bulkUpdateFindingStatus = useCallback((findingIds: string[], status: RemediationStatus) => {
    const idSet = new Set(findingIds);
    setFindings((prev) =>
      prev.map((f) => (idSet.has(f.finding_id) ? { ...f, remediation_status: status } : f)),
    );
  }, []);

  const importFindings = useCallback(
    (rawText: string, format: "json" | "csv"): ImportValidationResult => {
      const targetEng = activeEngagementId === "ALL" ? engagements[0].engagement_id : activeEngagementId;
      const targetAst = INITIAL_DATASET.assets[0].asset_id;
      const { findings: parsed, errors } = parseAndImportFindingsPayload(
        rawText,
        format,
        targetEng,
        targetAst,
      );
      if (parsed.length > 0) {
        setFindings((prev) => [...parsed, ...prev]);
      }
      return { imported: parsed.length, errors };
    },
    [activeEngagementId, engagements],
  );

  const upsertEngagement = useCallback(
    (eng: Omit<MockEngagement, "freshness_label"> & { freshness_label?: string }) => {
      const record: MockEngagement = {
        ...eng,
        freshness_label: eng.freshness_label ?? "Demo Mode (Unsaved Local State)",
      };
      setEngagements((prev) => {
        const exists = prev.some((e) => e.engagement_id === eng.engagement_id);
        return exists
          ? prev.map((e) => (e.engagement_id === eng.engagement_id ? record : e))
          : [record, ...prev];
      });
    },
    [],
  );

  const value = useMemo<MockDataContextValue>(
    () => ({
      organizationName: INITIAL_DATASET.organization.name,
      demoRole,
      setDemoRole,
      demoUserEmail,
      setDemoUserEmail,
      engagements,
      activeEngagementId,
      setActiveEngagementId,
      assets: INITIAL_DATASET.assets,
      findings,
      graphNodes: INITIAL_DATASET.attack_graph.nodes,
      graphEdges: INITIAL_DATASET.attack_graph.edges,
      dataSources: INITIAL_DATASET.data_sources,
      models: INITIAL_DATASET.models,
      reportTemplates: INITIAL_DATASET.report_templates,
      createFinding,
      updateFindingStatus,
      bulkUpdateFindingStatus,
      importFindings,
      upsertEngagement,
    }),
    [
      activeEngagementId,
      bulkUpdateFindingStatus,
      createFinding,
      demoRole,
      demoUserEmail,
      engagements,
      findings,
      importFindings,
      updateFindingStatus,
      upsertEngagement,
    ],
  );

  return <MockDataContext.Provider value={value}>{children}</MockDataContext.Provider>;
};

export function useMockData(): MockDataContextValue {
  const ctx = useContext(MockDataContext);
  if (!ctx) {
    throw new Error("useMockData must be used inside MockDataProvider");
  }
  return ctx;
}
