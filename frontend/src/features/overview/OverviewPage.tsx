import React, { useMemo, useState } from "react";
import { ArrowUpRight, Flame, ShieldAlert, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableRow,
  EmptyState,
  PageHeader,
  SearchInput,
  Select,
} from "../../components";
import {
  formatRankMovement,
  formatSignalValue,
  priorityToBadgeTone,
  ssvcToBadgeTone,
} from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

export const OverviewPage: React.FC = () => {
  const {
    engagements,
    activeEngagementId,
    setActiveEngagementId,
    assets,
    findings,
  } = useMockData();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const scopedFindings = useMemo(() => {
    const byEng =
      activeEngagementId === "ALL"
        ? findings
        : findings.filter((f) => f.engagement_id === activeEngagementId);
    const q = query.trim().toLowerCase();
    const searched = q
      ? byEng.filter(
          (f) =>
            f.title.toLowerCase().includes(q) ||
            (f.cve_id ?? "").toLowerCase().includes(q) ||
            (f.cwe_id ?? "").toLowerCase().includes(q),
        )
      : byEng;
    return [...searched].sort(
      (a, b) => (b.final_rank_score ?? -1) - (a.final_rank_score ?? -1),
    );
  }, [activeEngagementId, findings, query]);

  const assetMap = useMemo(
    () => new Map(assets.map((a) => [a.asset_id, a])),
    [assets],
  );

  const selectedFinding =
    scopedFindings.find((f) => f.finding_id === selectedId) ??
    scopedFindings[0] ??
    null;

  const activeEngagement = engagements.find(
    (e) => e.engagement_id === activeEngagementId,
  );

  const kpis = useMemo(() => {
    const critical = scopedFindings.filter((f) => f.priority === "Critical").length;
    const high = scopedFindings.filter((f) => f.priority === "High").length;
    const actionAct = scopedFindings.filter((f) => f.ssvc?.decision_label === "Act").length;
    const kevCount = scopedFindings.filter((f) => f.kev_flag === true).length;
    const cveCount = scopedFindings.filter((f) => f.finding_type === "cve").length;
    const nonCveCount = scopedFindings.length - cveCount;
    const crownAssetsAtRisk = new Set(
      scopedFindings
        .filter((f) => assetMap.get(f.asset_id)?.is_crown_jewel || f.reachability_to_crown_jewel)
        .map((f) => f.asset_id),
    ).size;
    return { critical, high, actionAct, kevCount, cveCount, nonCveCount, crownAssetsAtRisk };
  }, [assetMap, scopedFindings]);

  const priorityCounts = useMemo(
    () => ({
      Critical: scopedFindings.filter((f) => f.priority === "Critical").length,
      High: scopedFindings.filter((f) => f.priority === "High").length,
      Medium: scopedFindings.filter((f) => f.priority === "Medium").length,
      Low: scopedFindings.filter((f) => f.priority === "Low").length,
    }),
    [scopedFindings],
  );

  const urgentFindings = scopedFindings.slice(0, 3);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Findings Prioritization Overview"
        subtitle={
          activeEngagement
            ? `${activeEngagement.name} · ${activeEngagement.freshness_label}`
            : "All Demo Engagements · Mock Snapshot"
        }
        actions={
          <Select
            id="overview-engagement-select"
            aria-label="Filter by engagement"
            value={activeEngagementId}
            onChange={(e) => setActiveEngagementId(e.target.value)}
            options={[
              { value: "ALL", label: "All Engagements" },
              ...engagements.map((e) => ({
                value: e.engagement_id,
                label: `${e.code} (${e.status})`,
              })),
            ]}
          />
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted">Total Unified Findings</p>
            <p className="mt-1 text-2xl font-bold text-ink">{scopedFindings.length}</p>
            <p className="mt-1 text-xs text-muted">
              {kpis.cveCount} CVE · {kpis.nonCveCount} Non-CVE
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted">Critical / High</p>
            <p className="mt-1 text-2xl font-bold text-severity-critical">
              {kpis.critical} <span className="text-base text-severity-high">/ {kpis.high}</span>
            </p>
            <p className="mt-1 text-xs text-muted">Stage 2b contextual bands</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted">SSVC Immediate (Act)</p>
            <p className="mt-1 text-2xl font-bold text-ink">{kpis.actionAct}</p>
            <p className="mt-1 text-xs text-muted">Deterministic rule label</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted">CISA KEV Listed</p>
            <p className="mt-1 text-2xl font-bold text-ink">{kpis.kevCount}</p>
            <p className="mt-1 text-xs text-muted">Active exploitation observed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted">Systems at Crown-Jewel Risk</p>
            <p className="mt-1 text-2xl font-bold text-ink">{kpis.crownAssetsAtRisk}</p>
            <p className="mt-1 text-xs text-muted">Direct or chain-reachable</p>
          </CardContent>
        </Card>
      </div>

      {/* Priority Mix + Urgent Findings */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Priority Mix" subtitle="Backend-assigned Stage 2b bands (mock)" />
          <CardContent className="space-y-3">
            {(["Critical", "High", "Medium", "Low"] as const).map((band) => {
              const count = priorityCounts[band];
              const pct = scopedFindings.length
                ? Math.round((count / scopedFindings.length) * 100)
                : 0;
              return (
                <div key={band} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <Badge tone={priorityToBadgeTone(band)}>{band}</Badge>
                    <span className="font-medium text-ink">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-canvas">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Urgent Findings Requiring Action"
            subtitle="Top ranked items across CVEs and manual pentests"
            action={
              <Link to="/findings" className="text-xs font-medium text-accent hover:underline">
                View all findings
              </Link>
            }
          />
          <CardContent className="space-y-3">
            {urgentFindings.length === 0 ? (
              <EmptyState
                title="No findings in scope"
                description="Adjust the engagement selector or search filter."
              />
            ) : (
              urgentFindings.map((f) => {
                const asset = assetMap.get(f.asset_id);
                return (
                  <div
                    key={f.finding_id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-canvas/50 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={priorityToBadgeTone(f.priority)}>
                          {f.priority ?? "Pending"}
                        </Badge>
                        <span className="font-mono text-xs text-muted">
                          {f.cve_id ?? f.cwe_id ?? f.finding_id}
                        </span>
                        {f.kev_flag && (
                          <Badge tone="critical" icon={<Flame className="h-3 w-3" />}>
                            KEV
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-ink">{f.title}</p>
                      <p className="text-xs text-muted">
                        Asset: {asset?.name ?? f.asset_id} · Movement: {formatRankMovement(f.rank_movement)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setSelectedId(f.finding_id)}
                    >
                      Inspect
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Prioritized Queue + Contextual Detail Drawer */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SearchInput
              id="overview-search"
              value={query}
              onChange={setQuery}
              placeholder="Filter overview by CVE, CWE, or title..."
              className="w-full sm:w-80"
            />
          </div>

          <DataTable caption="Overview prioritized findings">
            <DataTableHead>
              <DataTableRow>
                <DataTableCell asHeader>Rank</DataTableCell>
                <DataTableCell asHeader>Priority</DataTableCell>
                <DataTableCell asHeader>Finding</DataTableCell>
                <DataTableCell asHeader>Type</DataTableCell>
                <DataTableCell asHeader>Score</DataTableCell>
                <DataTableCell asHeader>Delta</DataTableCell>
              </DataTableRow>
            </DataTableHead>
            <DataTableBody>
              {scopedFindings.map((f) => (
                <DataTableRow
                  key={f.finding_id}
                  selected={selectedFinding?.finding_id === f.finding_id}
                  className="cursor-pointer"
                  onClick={() => setSelectedId(f.finding_id)}
                >
                  <DataTableCell className="font-mono text-xs">#{f.final_rank}</DataTableCell>
                  <DataTableCell>
                    <Badge tone={priorityToBadgeTone(f.priority)}>
                      {f.priority ?? "Pending"}
                    </Badge>
                  </DataTableCell>
                  <DataTableCell>
                    <p className="font-medium text-ink">{f.title}</p>
                    <p className="font-mono text-xs text-muted">
                      {f.cve_id ?? f.cwe_id ?? f.finding_id}
                    </p>
                  </DataTableCell>
                  <DataTableCell className="text-xs uppercase text-muted">
                    {f.finding_type === "cve" ? "CVE" : "Non-CVE"}
                  </DataTableCell>
                  <DataTableCell className="font-mono text-xs">
                    {formatSignalValue(f.final_rank_score, { decimals: 2 })}
                  </DataTableCell>
                  <DataTableCell className="text-xs text-muted">
                    {formatRankMovement(f.rank_movement)}
                  </DataTableCell>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        </div>

        <Card>
          <CardHeader
            title="Contextual Detail"
            subtitle={selectedFinding ? selectedFinding.finding_id : "Select a finding"}
          />
          <CardContent>
            {!selectedFinding ? (
              <EmptyState
                title="No finding selected"
                description="Click any row to inspect contextual scoring and SSVC status."
              />
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <p className="font-semibold text-sm text-ink">{selectedFinding.title}</p>
                  <p className="mt-1 text-muted">{selectedFinding.description}</p>
                </div>

                <dl className="grid grid-cols-2 gap-2 rounded-lg bg-canvas p-3">
                  <div>
                    <dt className="text-muted">CVSS Base</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {formatSignalValue(selectedFinding.cvss_base_score, { decimals: 1 })}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">EPSS</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {formatSignalValue(selectedFinding.epss_score, {
                        applicable: selectedFinding.finding_type === "cve",
                        decimals: 3,
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Stage 2a p_key</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {formatSignalValue(selectedFinding.p_key_lgbm, {
                        applicable: selectedFinding.finding_type === "cve",
                        decimals: 3,
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Context Score</dt>
                    <dd className="font-mono font-semibold text-ink">
                      {formatSignalValue(selectedFinding.context_score, { decimals: 2 })}
                    </dd>
                  </div>
                </dl>

                {selectedFinding.ssvc && (
                  <div className="flex items-center justify-between rounded-lg border border-line p-2.5">
                    <span className="flex items-center gap-1.5 font-medium text-ink">
                      <ShieldCheck className="h-4 w-4 text-accent" />
                      SSVC Decision
                    </span>
                    <Badge tone={ssvcToBadgeTone(selectedFinding.ssvc.decision_label)}>
                      {selectedFinding.ssvc.decision_label}
                    </Badge>
                  </div>
                )}

                {selectedFinding.llm_narration && (
                  <div className="rounded-lg border border-blue-200 bg-accent-soft/60 p-3 dark:border-blue-900">
                    <p className="flex items-center gap-1 font-semibold text-accent">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Demo Narration (Non-Scoring)
                    </p>
                    <p className="mt-1 text-ink">{selectedFinding.llm_narration}</p>
                  </div>
                )}

                <Link
                  to={`/findings/${selectedFinding.finding_id}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Open Full Breakdown
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
