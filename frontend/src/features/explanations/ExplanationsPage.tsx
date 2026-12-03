import React, { useState } from "react";
import { ShieldAlert } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  PageHeader,
  Select,
} from "../../components";
import { ssvcToBadgeTone } from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

export const ExplanationsPage: React.FC = () => {
  const { findings } = useMockData();
  const [selectedId, setSelectedId] = useState(findings[0]?.finding_id ?? "");
  const finding = findings.find((f) => f.finding_id === selectedId) ?? findings[0];

  if (!finding) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Explanations & Decision Audit"
        subtitle="Separates Stage 2a SHAP attributions, deterministic SSVC rules, and non-scoring LLM narration"
        actions={
          <Select
            id="explain-finding-select"
            aria-label="Select finding to inspect"
            value={finding.finding_id}
            onChange={(e) => setSelectedId(e.target.value)}
            options={findings.map((f) => ({
              value: f.finding_id,
              label: `${f.finding_id}: ${f.title.slice(0, 48)}`,
            }))}
          />
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="1. SHAP Contributions (Stage 2a)" subtitle="Explains p_key_lgbm only" />
          <CardContent className="space-y-2 text-xs">
            {finding.shap_attributions.length === 0 ? (
              <p className="text-muted">Not Applicable for non-CVE findings without Stage 2a scoring.</p>
            ) : (
              finding.shap_attributions.map((item) => (
                <div key={item.feature_name} className="flex justify-between rounded-md bg-canvas px-3 py-2 font-mono">
                  <span>{item.feature_name} = {item.feature_value}</span>
                  <span>{item.shap_value >= 0 ? `+${item.shap_value.toFixed(3)}` : item.shap_value.toFixed(3)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="2. Deterministic SSVC" subtitle={finding.ssvc?.rule_version ?? "Pending"} />
          <CardContent className="space-y-3 text-xs">
            {finding.ssvc ? (
              <>
                <Badge tone={ssvcToBadgeTone(finding.ssvc.decision_label)}>
                  Decision: {finding.ssvc.decision_label}
                </Badge>
                <ul className="space-y-1 text-muted">
                  <li>Exploitation: {finding.ssvc.exploitation}</li>
                  <li>Automatable: {finding.ssvc.automatable}</li>
                  <li>Technical Impact: {finding.ssvc.technical_impact}</li>
                  <li>Mission & Well-being: {finding.ssvc.mission_wellbeing}</li>
                </ul>
              </>
            ) : (
              <p className="text-muted">No SSVC decision recorded.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="3. Demo LLM Narration" subtitle="Read-only evidence summary" />
          <CardContent className="space-y-2 text-xs">
            <div className="rounded-lg border border-blue-200 bg-accent-soft/60 p-3 dark:border-blue-900">
              <p className="flex items-center gap-1 font-semibold text-accent">
                <ShieldAlert className="h-3.5 w-3.5" />
                Non-Scoring Demo Narration
              </p>
              <p className="mt-1 text-ink">
                {finding.llm_narration ?? "Narration unavailable for this finding."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
