import React, { useMemo, useState } from "react";
import { Download, FileText } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  PageHeader,
  Select,
  Toast,
  Tooltip,
} from "../../components";
import {
  buildCsvString,
  downloadCsvFile,
  formatSignalValue,
} from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

export const ReportsPage: React.FC = () => {
  const { reportTemplates, engagements, findings, assets } = useMockData();
  const [templateId, setTemplateId] = useState(reportTemplates[0]?.id ?? "executive_summary");
  const [engagementId, setEngagementId] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.asset_id, a])), [assets]);

  const matchingFindings = useMemo(
    () =>
      findings.filter((f) => {
        if (engagementId !== "ALL" && f.engagement_id !== engagementId) return false;
        if (priorityFilter !== "ALL" && f.priority !== priorityFilter) return false;
        return true;
      }),
    [engagementId, findings, priorityFilter],
  );

  const handleCsvExport = () => {
    const headers = [
      "report_template",
      "finding_id",
      "priority",
      "type",
      "cve_or_cwe",
      "title",
      "asset",
      "final_rank_score",
      "ssvc_decision",
      "remediation_status",
    ];
    const rows = matchingFindings.map((f) => [
      templateId,
      f.finding_id,
      f.priority ?? "Pending",
      f.finding_type,
      f.cve_id ?? f.cwe_id ?? "",
      f.title,
      assetMap.get(f.asset_id)?.name ?? f.asset_id,
      formatSignalValue(f.final_rank_score, { decimals: 2 }),
      f.ssvc?.decision_label ?? "Pending",
      f.remediation_status,
    ]);
    const csv = buildCsvString(headers, rows);
    downloadCsvFile(`vulnprio-${templateId}-demo.csv`, csv);
    setToastMsg(`Generated CSV report (${matchingFindings.length} rows).`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Exports"
        subtitle="Generate filtered CSV exports (PDF rendering scheduled for post-CSV phase)"
      />

      {toastMsg && (
        <Toast tone="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {reportTemplates.map((tpl) => {
          const selected = tpl.id === templateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setTemplateId(tpl.id)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                selected ? "border-accent bg-accent-soft/50" : "border-line bg-surface hover:bg-canvas"
              }`}
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <FileText className="h-4 w-4 text-accent" />
                {tpl.name}
              </p>
              <p className="mt-1 text-xs text-muted">{tpl.description}</p>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader title="Export Filters" subtitle={`Matches ${matchingFindings.length} finding(s)`} />
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              id="report-engagement"
              label="Engagement Scope"
              value={engagementId}
              onChange={(e) => setEngagementId(e.target.value)}
              options={[
                { value: "ALL", label: "All Engagements" },
                ...engagements.map((e) => ({ value: e.engagement_id, label: e.name })),
              ]}
            />
            <Select
              id="report-priority"
              label="Priority Filter"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              options={[
                { value: "ALL", label: "All Priorities" },
                { value: "Critical", label: "Critical" },
                { value: "High", label: "High" },
                { value: "Medium", label: "Medium" },
                { value: "Low", label: "Low" },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={handleCsvExport}>
              Export CSV Report
            </Button>
            <Tooltip content="PDF export is pending backend report renderer integration">
              <Button size="sm" variant="secondary" disabled>
                Export PDF (Pending)
              </Button>
            </Tooltip>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
