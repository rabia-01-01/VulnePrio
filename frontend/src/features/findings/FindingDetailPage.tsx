import React, { useMemo, useState } from "react";
import { ArrowLeft, GitBranch, ShieldAlert, SlidersHorizontal } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PageHeader,
  Select,
} from "../../components";
import {
  formatRankMovement,
  formatSignalValue,
  priorityToBadgeTone,
  ssvcToBadgeTone,
  type RemediationStatus,
} from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

export const FindingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { findings, assets, updateFindingStatus } = useMockData();

  const finding = useMemo(
    () => findings.find((f) => f.finding_id === id) ?? null,
    [findings, id],
  );
  const asset = useMemo(
    () => (finding ? assets.find((a) => a.asset_id === finding.asset_id) ?? null : null),
    [assets, finding],
  );

  const [simCriticality, setSimCriticality] = useState<number>(
    asset?.criticality_rating ?? 3,
  );

  if (!finding) {
    return (
      <EmptyState
        title="Finding not found"
        description={`No finding matches identifier '${id ?? ""}'.`}
        action={
          <Link to="/findings" className="text-xs font-medium text-accent hover:underline">
            Return to Findings
          </Link>
        }
      />
    );
  }

  const isCve = finding.finding_type === "cve";
  const simScenario = finding.what_if_scenarios[String(simCriticality)] ?? null;
  const similarFindings = findings.filter((f) => finding.similar_ids.includes(f.finding_id));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-muted">
        <Link to="/findings" className="inline-flex items-center gap-1 text-accent hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Findings
        </Link>
      </div>

      <PageHeader
        title={finding.title}
        subtitle={`${finding.finding_id} · ${finding.cve_id ?? finding.cwe_id ?? "Manual Finding"} · Source: ${finding.source}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={priorityToBadgeTone(finding.priority)}>
              {finding.priority ?? "Pending"}
            </Badge>
            <Select
              id="detail-remediation-status"
              aria-label="Remediation status"
              value={finding.remediation_status}
              onChange={(e) =>
                updateFindingStatus(finding.finding_id, e.target.value as RemediationStatus)
              }
              options={[
                { value: "open", label: "Open" },
                { value: "in_progress", label: "In Progress" },
                { value: "mitigated", label: "Mitigated" },
                { value: "resolved", label: "Resolved" },
                { value: "accepted_risk", label: "Accepted Risk" },
              ]}
            />
          </div>
        }
      />

      {/* Signals & Rank Movement */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Vulnerability & Threat Signals" subtitle="Null vs. Zero vs. Not Applicable preserved" />
          <CardContent className="space-y-4">
            <p className="text-sm text-ink">{finding.description}</p>
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-canvas p-4 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-muted">CVSS Base</dt>
                <dd className="font-mono font-semibold">
                  {formatSignalValue(finding.cvss_base_score, { decimals: 1 })}
                </dd>
              </div>
              <div>
                <dt className="text-muted">EPSS Score</dt>
                <dd className="font-mono font-semibold">
                  {formatSignalValue(finding.epss_score, { applicable: isCve, decimals: 3 })}
                </dd>
              </div>
              <div>
                <dt className="text-muted">CISA KEV</dt>
                <dd className="font-semibold">
                  {formatSignalValue(finding.kev_flag, { applicable: isCve })}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Public PoCs</dt>
                <dd className="font-mono font-semibold">
                  {formatSignalValue(finding.poc_count)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Exploits</dt>
                <dd className="font-mono font-semibold">
                  {formatSignalValue(finding.exploit_count)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Metasploit</dt>
                <dd className="font-semibold">
                  {formatSignalValue(finding.metasploit_present, { applicable: isCve })}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Credential Breach Count</dt>
                <dd className="font-mono font-semibold">
                  {formatSignalValue(finding.credential_breach_count)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Affected Asset</dt>
                <dd className="font-semibold">
                  {asset ? `${asset.name} (${asset.criticality_rating}/5)` : finding.asset_id}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Stage 2a & 2b Score Breakdown" subtitle="Pre-computed demo values" />
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Baseline → Final Rank</span>
              <span className="font-mono font-semibold">
                #{finding.baseline_rank} → #{finding.final_rank} ({formatRankMovement(finding.rank_movement)})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Stage 2a p_key_lgbm</span>
              <span className="font-mono font-semibold">
                {formatSignalValue(finding.p_key_lgbm, { applicable: isCve, decimals: 3 })}
              </span>
            </div>
            {finding.breakdown ? (
              <dl className="space-y-1.5 rounded-lg bg-canvas p-3">
                <div className="flex justify-between">
                  <dt className="text-muted">Base ({finding.breakdown.base_signal_source})</dt>
                  <dd className="font-mono">{finding.breakdown.base_signal_value.toFixed(3)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Criticality Multiplier</dt>
                  <dd className="font-mono">{finding.breakdown.criticality_multiplier.toFixed(2)}×</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Chain Multiplier</dt>
                  <dd className="font-mono">{finding.breakdown.chain_multiplier.toFixed(2)}×</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Credential Multiplier</dt>
                  <dd className="font-mono">{finding.breakdown.credential_multiplier.toFixed(2)}×</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-1.5 font-semibold">
                  <dt>KEV Override</dt>
                  <dd>{finding.breakdown.kev_override_applied ? "Applied" : "No"}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-muted">Score breakdown pending backend pipeline run.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* What-if Simulator + Attack Chain Preview */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Read-Only What-If Simulation"
            subtitle="Scenario preview using pre-computed mock outcomes (does not mutate asset)"
            action={<SlidersHorizontal className="h-4 w-4 text-muted" />}
          />
          <CardContent className="space-y-3 text-xs">
            <label htmlFor="whatif-slider" className="block font-medium text-ink">
              Simulated Asset Criticality: <span className="font-mono">{simCriticality} / 5</span>{" "}
              (Current: {asset?.criticality_rating ?? "N/A"})
            </label>
            <input
              id="whatif-slider"
              type="range"
              min={1}
              max={5}
              value={simCriticality}
              onChange={(e) => setSimCriticality(Number(e.target.value))}
              className="w-full"
            />
            {simScenario ? (
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-canvas p-3">
                <div>
                  <span className="text-muted">Simulated Score</span>
                  <p className="font-mono font-semibold">{simScenario.final_rank_score.toFixed(2)}</p>
                </div>
                <div>
                  <span className="text-muted">Simulated Rank</span>
                  <p className="font-mono font-semibold">#{simScenario.simulated_rank}</p>
                </div>
                <div>
                  <span className="text-muted">Simulated Band</span>
                  <p className="mt-0.5">
                    <Badge tone={priorityToBadgeTone(simScenario.priority)}>
                      {simScenario.priority}
                    </Badge>
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-muted">No pre-computed simulation scenario for this finding.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Attack-Chain & Graph Context"
            subtitle="NetworkX topology summary"
            action={
              <Link to="/attack-graph" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">
                <GitBranch className="h-3.5 w-3.5" />
                Open Graph
              </Link>
            }
          />
          <CardContent className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-canvas p-3">
              <p className="text-muted">Crown-Jewel Reachable</p>
              <p className="mt-1 font-semibold">{finding.reachability_to_crown_jewel ? "Yes" : "No"}</p>
            </div>
            <div className="rounded-lg bg-canvas p-3">
              <p className="text-muted">Enables Admin Takeover</p>
              <p className="mt-1 font-semibold">{finding.enables_admin_takeover ? "Yes" : "No"}</p>
            </div>
            <div className="rounded-lg bg-canvas p-3">
              <p className="text-muted">Blast Radius</p>
              <p className="mt-1 font-mono font-semibold">{finding.blast_radius} asset(s)</p>
            </div>
            <div className="rounded-lg bg-canvas p-3">
              <p className="text-muted">Betweenness Centrality</p>
              <p className="mt-1 font-mono font-semibold">{finding.betweenness_centrality.toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SHAP, SSVC & Narration */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="SHAP Feature Attributions" subtitle="Stage 2a model drivers" />
          <CardContent className="space-y-2 text-xs">
            {finding.shap_attributions.length === 0 ? (
              <p className="text-muted">
                {isCve
                  ? "No SHAP attributions available."
                  : "Not Applicable: Stage 2a SHAP applies only to CVE LightGBM predictions."}
              </p>
            ) : (
              finding.shap_attributions.map((s) => (
                <div key={s.feature_name} className="space-y-1">
                  <div className="flex justify-between font-mono">
                    <span>
                      {s.feature_name} ({s.feature_value})
                    </span>
                    <span className={s.shap_value >= 0 ? "text-severity-critical" : "text-severity-low"}>
                      {s.shap_value >= 0 ? `+${s.shap_value.toFixed(3)}` : s.shap_value.toFixed(3)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-canvas">
                    <div
                      className={`h-full rounded-full ${s.shap_value >= 0 ? "bg-severity-critical" : "bg-severity-low"}`}
                      style={{ width: `${Math.min(100, Math.abs(s.shap_value) * 250)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Deterministic SSVC Decision" subtitle={finding.ssvc?.rule_version ?? "Pending"} />
          <CardContent className="space-y-2 text-xs">
            {finding.ssvc ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Action Label</span>
                  <Badge tone={ssvcToBadgeTone(finding.ssvc.decision_label)}>
                    {finding.ssvc.decision_label}
                  </Badge>
                </div>
                <dl className="space-y-1 rounded-lg bg-canvas p-3">
                  <div className="flex justify-between">
                    <dt className="text-muted">Exploitation</dt>
                    <dd className="capitalize">{finding.ssvc.exploitation}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Automatable</dt>
                    <dd className="capitalize">{finding.ssvc.automatable}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Technical Impact</dt>
                    <dd className="capitalize">{finding.ssvc.technical_impact}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Mission & Well-being</dt>
                    <dd className="capitalize">{finding.ssvc.mission_wellbeing}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="text-muted">SSVC decision pending evaluation.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="LLM Narration & Similar Findings" subtitle="Non-scoring demo summary" />
          <CardContent className="space-y-3 text-xs">
            {finding.llm_narration ? (
              <div className="rounded-lg border border-blue-200 bg-accent-soft/60 p-3 dark:border-blue-900">
                <p className="flex items-center gap-1 font-semibold text-accent">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  AI Narration (Read-Only)
                </p>
                <p className="mt-1 text-ink">{finding.llm_narration}</p>
              </div>
            ) : (
              <p className="text-muted">LLM narration disabled or not generated.</p>
            )}
            <div>
              <p className="font-semibold text-ink">Semantically Similar Findings</p>
              {similarFindings.length === 0 ? (
                <p className="mt-1 text-muted">No related findings linked in demo fixture.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {similarFindings.map((sim) => (
                    <li key={sim.finding_id}>
                      <Link to={`/findings/${sim.finding_id}`} className="text-accent hover:underline">
                        {sim.finding_id}: {sim.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
