import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Link, useParams } from "react-router-dom";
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
  Modal,
  PageHeader,
  Select,
} from "../../components";
import { formatRankMovement, priorityToBadgeTone } from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

export const EngagementsPage: React.FC = () => {
  const { engagements, findings, assets, upsertEngagement } = useMockData();
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"planned" | "active" | "completed" | "archived">("active");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    upsertEngagement({
      engagement_id: `ENG-${Date.now()}`,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      status,
      start_date: "2026-12-01",
      end_date: "2027-01-15",
    });
    setCode("");
    setName("");
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Engagements"
        subtitle="Assessment scope, active status, and contextual exposure totals"
        actions={
          <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setModalOpen(true)}>
            New Engagement
          </Button>
        }
      />

      <DataTable caption="Security engagements">
        <DataTableHead>
          <DataTableRow>
            <DataTableCell asHeader>Code</DataTableCell>
            <DataTableCell asHeader>Engagement Name</DataTableCell>
            <DataTableCell asHeader>Status</DataTableCell>
            <DataTableCell asHeader>Window</DataTableCell>
            <DataTableCell asHeader>Assets</DataTableCell>
            <DataTableCell asHeader>Findings</DataTableCell>
            <DataTableCell asHeader>KEV Count</DataTableCell>
          </DataTableRow>
        </DataTableHead>
        <DataTableBody>
          {engagements.map((eng) => {
            const engFindings = findings.filter((f) => f.engagement_id === eng.engagement_id);
            const engAssets = assets.filter((a) => a.engagement_id === eng.engagement_id);
            const kevCount = engFindings.filter((f) => f.kev_flag === true).length;
            return (
              <DataTableRow key={eng.engagement_id}>
                <DataTableCell className="font-mono text-xs">{eng.code}</DataTableCell>
                <DataTableCell>
                  <Link to={`/engagements/${eng.engagement_id}`} className="font-medium text-accent hover:underline">
                    {eng.name}
                  </Link>
                </DataTableCell>
                <DataTableCell>
                  <Badge tone={eng.status === "active" ? "low" : "neutral"}>{eng.status}</Badge>
                </DataTableCell>
                <DataTableCell className="text-xs text-muted">
                  {eng.start_date} → {eng.end_date}
                </DataTableCell>
                <DataTableCell className="font-mono text-xs">{engAssets.length}</DataTableCell>
                <DataTableCell className="font-mono text-xs">{engFindings.length}</DataTableCell>
                <DataTableCell className="font-mono text-xs">{kevCount}</DataTableCell>
              </DataTableRow>
            );
          })}
        </DataTableBody>
      </DataTable>

      <Modal open={modalOpen} title="Create Engagement (Demo)" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-3 text-sm">
          <div>
            <label htmlFor="eng-code" className="block text-xs font-medium text-muted">
              Engagement Code
            </label>
            <input
              id="eng-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ACME-2027-Q1"
              className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="eng-name" className="block text-xs font-medium text-muted">
              Name
            </label>
            <input
              id="eng-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Q1 Core Payment Assessment"
              className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
            />
          </div>
          <Select
            id="eng-status"
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            options={[
              { value: "active", label: "Active" },
              { value: "planned", label: "Planned" },
              { value: "completed", label: "Completed" },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Create Engagement
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const EngagementDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { engagements, findings, assets } = useMockData();
  const engagement = engagements.find((e) => e.engagement_id === id);

  if (!engagement) {
    return <EmptyState title="Engagement not found" description="Select an active engagement from the list." />;
  }

  const scopedFindings = findings.filter((f) => f.engagement_id === engagement.engagement_id);
  const crownAssets = assets.filter(
    (a) => a.engagement_id === engagement.engagement_id && a.is_crown_jewel,
  );
  const movers = [...scopedFindings].sort((a, b) => Math.abs(b.rank_movement) - Math.abs(a.rank_movement));

  return (
    <div className="space-y-6">
      <PageHeader title={engagement.name} subtitle={`${engagement.code} · ${engagement.freshness_label}`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Findings in Scope</p>
            <p className="mt-1 text-2xl font-bold">{scopedFindings.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">Crown-Jewel Assets</p>
            <p className="mt-1 text-2xl font-bold">{crownAssets.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">KEV Findings</p>
            <p className="mt-1 text-2xl font-bold">
              {scopedFindings.filter((f) => f.kev_flag === true).length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader title="Biggest Rank Movements" subtitle="Baseline CVSS/EPSS vs. Stage 2b contextual rank" />
        <CardContent className="space-y-2 text-xs">
          {movers.map((f) => (
            <div key={f.finding_id} className="flex items-center justify-between border-b border-line pb-2 last:border-none">
              <div>
                <Link to={`/findings/${f.finding_id}`} className="font-medium text-accent hover:underline">
                  {f.title}
                </Link>
                <p className="text-muted">Rank #{f.baseline_rank} → #{f.final_rank}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={priorityToBadgeTone(f.priority)}>{f.priority ?? "Pending"}</Badge>
                <span className="font-mono">{formatRankMovement(f.rank_movement)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
