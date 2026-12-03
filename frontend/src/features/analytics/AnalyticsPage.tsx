import React, { useMemo } from "react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PageHeader,
} from "../../components";
import { formatRankMovement, priorityToBadgeTone } from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

export const AnalyticsPage: React.FC = () => {
  const { findings, assets } = useMockData();

  const stats = useMemo(() => {
    const priorities = ["Critical", "High", "Medium", "Low"] as const;
    const byPriority = priorities.map((p) => ({
      label: p,
      count: findings.filter((f) => f.priority === p).length,
    }));

    const remediationStates = ["open", "in_progress", "mitigated", "resolved"] as const;
    const byRemediation = remediationStates.map((st) => ({
      label: st.replace("_", " "),
      count: findings.filter((f) => f.remediation_status === st).length,
    }));

    const assetRisk = assets
      .map((a) => {
        const linked = findings.filter((f) => f.asset_id === a.asset_id);
        const topScore = Math.max(0, ...linked.map((f) => f.final_rank_score ?? 0));
        return { asset: a, count: linked.length, topScore };
      })
      .sort((a, b) => b.topScore - a.topScore);

    const movers = [...findings]
      .sort((a, b) => Math.abs(b.rank_movement) - Math.abs(a.rank_movement))
      .slice(0, 4);

    const cveCount = findings.filter((f) => f.finding_type === "cve").length;
    const nonCveCount = findings.length - cveCount;
    return { byPriority, byRemediation, assetRisk, movers, cveCount, nonCveCount };
  }, [assets, findings]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Analytics"
        subtitle="Engagement distributions and contextual movers (Demo Fixture Snapshot)"
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Findings by Priority" subtitle="Unit: count of findings" />
          <CardContent className="space-y-3 text-xs">
            {stats.byPriority.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between">
                  <Badge tone={priorityToBadgeTone(row.label)}>{row.label}</Badge>
                  <span className="font-mono font-semibold">{row.count}</span>
                </div>
                <div className="h-2 rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${findings.length ? (row.count / findings.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="CVE vs. Non-CVE & Remediation" subtitle="Unified parity coverage" />
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-canvas p-3">
              <div>
                <p className="text-muted">CVE Findings</p>
                <p className="font-mono text-lg font-bold">{stats.cveCount}</p>
              </div>
              <div>
                <p className="text-muted">Manual Non-CVE</p>
                <p className="font-mono text-lg font-bold">{stats.nonCveCount}</p>
              </div>
            </div>
            <div className="space-y-1.5">
              {stats.byRemediation.map((r) => (
                <div key={r.label} className="flex justify-between capitalize">
                  <span className="text-muted">{r.label}</span>
                  <span className="font-mono font-semibold">{r.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Top Assets by Contextual Risk" subtitle="Sorted by highest finding score" />
          <CardContent className="space-y-2 text-xs">
            {stats.assetRisk.map(({ asset, count, topScore }) => (
              <div key={asset.asset_id} className="flex items-center justify-between border-b border-line pb-2 last:border-none">
                <div>
                  <p className="font-medium text-ink">{asset.name}</p>
                  <p className="text-muted">
                    Crit {asset.criticality_rating}/5 · {count} finding(s)
                  </p>
                </div>
                <span className="font-mono font-semibold">{topScore.toFixed(2)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Biggest Rank Movers" subtitle="Baseline CVSS/EPSS vs. Stage 2b rank" />
          <CardContent className="space-y-2 text-xs">
            {stats.movers.map((f) => (
              <div key={f.finding_id} className="flex items-center justify-between border-b border-line pb-2 last:border-none">
                <span className="truncate pr-3 font-medium text-ink">{f.title}</span>
                <span className="shrink-0 font-mono text-muted">
                  {formatRankMovement(f.rank_movement)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Historical Risk Trends" subtitle="Time-series snapshot requirement" />
          <CardContent>
            <EmptyState
              title="Historical snapshots unavailable in single demo export"
              description="Per project rules, time-series charts are only rendered when multi-run historical snapshots exist."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
