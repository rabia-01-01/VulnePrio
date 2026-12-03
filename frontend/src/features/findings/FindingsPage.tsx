import React, { useMemo, useState } from "react";
import { Download, Plus, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableRow,
  EmptyState,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  Toast,
} from "../../components";
import {
  buildCsvString,
  downloadCsvFile,
  formatRankMovement,
  formatSignalValue,
  priorityToBadgeTone,
  type RemediationStatus,
} from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

const PAGE_SIZE = 5;

export const FindingsPage: React.FC = () => {
  const {
    findings,
    assets,
    engagements,
    activeEngagementId,
    createFinding,
    bulkUpdateFindingStatus,
    importFindings,
  } = useMockData();

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [kevOnly, setKevOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"final_rank_score" | "cvss" | "epss" | "rank_movement">(
    "final_rank_score",
  );
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newType, setNewType] = useState<"non_cve" | "cve">("non_cve");
  const [newCve, setNewCve] = useState("");
  const [newCwe, setNewCwe] = useState("CWE-284");
  const [newCvss, setNewCvss] = useState("7.2");
  const [newAssetId, setNewAssetId] = useState(assets[0]?.asset_id ?? "AST-01");
  const [createErr, setCreateErr] = useState<string | null>(null);

  // Import modal state
  const [importOpen, setImportOpen] = useState(false);
  const [importFormat, setImportFormat] = useState<"csv" | "json">("csv");
  const [importText, setImportText] = useState(
    "title,cwe_id,cvss_base_score,description\nBroken Object Level Authorization,CWE-639,7.4,Pentest verified IDOR",
  );
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.asset_id, a])), [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = findings.filter((f) => {
      if (activeEngagementId !== "ALL" && f.engagement_id !== activeEngagementId) return false;
      if (priorityFilter !== "ALL" && f.priority !== priorityFilter) return false;
      if (typeFilter !== "ALL" && f.finding_type !== typeFilter) return false;
      if (statusFilter !== "ALL" && f.remediation_status !== statusFilter) return false;
      if (kevOnly && f.kev_flag !== true) return false;
      if (q) {
        const assetName = assetMap.get(f.asset_id)?.name.toLowerCase() ?? "";
        const hay = `${f.title} ${f.description} ${f.cve_id ?? ""} ${f.cwe_id ?? ""} ${assetName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "cvss") return (b.cvss_base_score ?? -1) - (a.cvss_base_score ?? -1);
      if (sortBy === "epss") return (b.epss_score ?? -1) - (a.epss_score ?? -1);
      if (sortBy === "rank_movement") return b.rank_movement - a.rank_movement;
      return (b.final_rank_score ?? -1) - (a.final_rank_score ?? -1);
    });
  }, [
    activeEngagementId,
    assetMap,
    findings,
    kevOnly,
    priorityFilter,
    search,
    sortBy,
    statusFilter,
    typeFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleExportCsv = () => {
    const headers = [
      "finding_id",
      "priority",
      "finding_type",
      "cve_id",
      "cwe_id",
      "title",
      "cvss_base_score",
      "epss_score",
      "kev_flag",
      "p_key_lgbm",
      "final_rank_score",
      "asset",
      "rank_movement",
      "remediation_status",
    ];
    const rows = filtered.map((f) => [
      f.finding_id,
      f.priority ?? "Pending",
      f.finding_type,
      f.cve_id ?? "",
      f.cwe_id ?? "",
      f.title,
      formatSignalValue(f.cvss_base_score, { decimals: 1 }),
      formatSignalValue(f.epss_score, { applicable: f.finding_type === "cve", decimals: 3 }),
      formatSignalValue(f.kev_flag, { applicable: f.finding_type === "cve" }),
      formatSignalValue(f.p_key_lgbm, { applicable: f.finding_type === "cve", decimals: 3 }),
      formatSignalValue(f.final_rank_score, { decimals: 2 }),
      assetMap.get(f.asset_id)?.name ?? f.asset_id,
      f.rank_movement,
      f.remediation_status,
    ]);
    const csv = buildCsvString(headers, rows);
    downloadCsvFile("vulnprio-findings-demo.csv", csv);
    setToastMsg(`Exported ${filtered.length} finding(s) to CSV.`);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setCreateErr("Finding title is required.");
      return;
    }
    const parsedCvss = newCvss.trim() ? Number(newCvss) : null;
    if (parsedCvss !== null && (Number.isNaN(parsedCvss) || parsedCvss < 0 || parsedCvss > 10)) {
      setCreateErr("CVSS base score must be between 0.0 and 10.0.");
      return;
    }
    const targetEng =
      activeEngagementId === "ALL" ? engagements[0].engagement_id : activeEngagementId;
    createFinding({
      engagement_id: targetEng,
      asset_id: newAssetId,
      finding_type: newType,
      cve_id: newType === "cve" ? newCve.trim() || null : null,
      cwe_id: newCwe.trim() || null,
      title: newTitle.trim(),
      description: newDesc.trim() || "Manual demo finding.",
      cvss_base_score: parsedCvss,
    });
    setCreateOpen(false);
    setNewTitle("");
    setNewDesc("");
    setCreateErr(null);
    setToastMsg("Created new demo finding (unscored until backend Stage 2a/2b run).");
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = importFindings(importText, importFormat);
    setImportErrors(res.errors);
    if (res.imported > 0) {
      setToastMsg(`Imported ${res.imported} finding(s) in demo mode.`);
      if (res.errors.length === 0) setImportOpen(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Unified Findings Queue"
        subtitle="CVEs and manual penetration-test findings ranked together (Demo Fixtures)"
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => setImportOpen(true)}
            >
              Import CSV / JSON
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </Button>
            <Button
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setCreateOpen(true)}
            >
              Add Finding
            </Button>
          </>
        }
      />

      {toastMsg && (
        <Toast tone="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4">
        <SearchInput
          id="findings-search"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search CVE, CWE, title, or asset..."
          className="w-full sm:w-64"
        />
        <Select
          id="filter-priority"
          label="Priority"
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "All Priorities" },
            { value: "Critical", label: "Critical" },
            { value: "High", label: "High" },
            { value: "Medium", label: "Medium" },
            { value: "Low", label: "Low" },
          ]}
        />
        <Select
          id="filter-type"
          label="Type"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "CVE + Non-CVE" },
            { value: "cve", label: "CVE Only" },
            { value: "non_cve", label: "Non-CVE Only" },
          ]}
        />
        <Select
          id="filter-status"
          label="Remediation"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "All Statuses" },
            { value: "open", label: "Open" },
            { value: "in_progress", label: "In Progress" },
            { value: "mitigated", label: "Mitigated" },
            { value: "resolved", label: "Resolved" },
          ]}
        />
        <Select
          id="sort-findings"
          label="Sort By"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          options={[
            { value: "final_rank_score", label: "Contextual Score" },
            { value: "cvss", label: "CVSS Score" },
            { value: "epss", label: "EPSS Score" },
            { value: "rank_movement", label: "Rank Movement" },
          ]}
        />
        <label className="flex items-center gap-2 pb-2 text-xs font-medium text-ink">
          <input
            type="checkbox"
            checked={kevOnly}
            onChange={(e) => {
              setKevOnly(e.target.checked);
              setPage(1);
            }}
          />
          KEV Only
        </label>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-accent-soft px-4 py-2 text-xs">
          <span className="font-medium text-ink">
            {selectedIds.length} finding(s) selected
          </span>
          <div className="flex items-center gap-2">
            {(["in_progress", "mitigated", "resolved"] as RemediationStatus[]).map((st) => (
              <Button
                key={st}
                size="sm"
                variant="secondary"
                onClick={() => {
                  bulkUpdateFindingStatus(selectedIds, st);
                  setToastMsg(`Marked ${selectedIds.length} finding(s) as ${st}.`);
                  setSelectedIds([]);
                }}
              >
                Mark {st.replace("_", " ")}
              </Button>
            ))}
          </div>
        </div>
      )}

      {pageRows.length === 0 ? (
        <EmptyState
          title="No matching findings"
          description="Try clearing one or more filters to view findings."
        />
      ) : (
        <DataTable caption="Unified CVE and non-CVE findings table">
          <DataTableHead>
            <DataTableRow>
              <DataTableCell asHeader>Sel</DataTableCell>
              <DataTableCell asHeader>Priority</DataTableCell>
              <DataTableCell asHeader>Title & ID</DataTableCell>
              <DataTableCell asHeader>Type</DataTableCell>
              <DataTableCell asHeader>CVSS</DataTableCell>
              <DataTableCell asHeader>EPSS</DataTableCell>
              <DataTableCell asHeader>KEV</DataTableCell>
              <DataTableCell asHeader>p_key</DataTableCell>
              <DataTableCell asHeader>Score</DataTableCell>
              <DataTableCell asHeader>Asset</DataTableCell>
              <DataTableCell asHeader>Movement</DataTableCell>
              <DataTableCell asHeader>Status</DataTableCell>
            </DataTableRow>
          </DataTableHead>
          <DataTableBody>
            {pageRows.map((f) => {
              const asset = assetMap.get(f.asset_id);
              const isCve = f.finding_type === "cve";
              return (
                <DataTableRow key={f.finding_id} selected={selectedIds.includes(f.finding_id)}>
                  <DataTableCell>
                    <input
                      type="checkbox"
                      aria-label={`Select ${f.finding_id}`}
                      checked={selectedIds.includes(f.finding_id)}
                      onChange={() => toggleSelect(f.finding_id)}
                    />
                  </DataTableCell>
                  <DataTableCell>
                    <Badge tone={priorityToBadgeTone(f.priority)}>
                      {f.priority ?? "Pending"}
                    </Badge>
                  </DataTableCell>
                  <DataTableCell>
                    <Link
                      to={`/findings/${f.finding_id}`}
                      className="font-medium text-accent hover:underline"
                    >
                      {f.title}
                    </Link>
                    <p className="font-mono text-xs text-muted">
                      {f.cve_id ?? f.cwe_id ?? f.finding_id}
                    </p>
                  </DataTableCell>
                  <DataTableCell className="text-xs uppercase text-muted">
                    {isCve ? "CVE" : "Non-CVE"}
                  </DataTableCell>
                  <DataTableCell className="font-mono text-xs">
                    {formatSignalValue(f.cvss_base_score, { decimals: 1 })}
                  </DataTableCell>
                  <DataTableCell className="font-mono text-xs">
                    {formatSignalValue(f.epss_score, { applicable: isCve, decimals: 3 })}
                  </DataTableCell>
                  <DataTableCell className="text-xs">
                    {formatSignalValue(f.kev_flag, { applicable: isCve })}
                  </DataTableCell>
                  <DataTableCell className="font-mono text-xs">
                    {formatSignalValue(f.p_key_lgbm, { applicable: isCve, decimals: 3 })}
                  </DataTableCell>
                  <DataTableCell className="font-mono text-xs font-semibold">
                    {formatSignalValue(f.final_rank_score, { decimals: 2 })}
                  </DataTableCell>
                  <DataTableCell className="text-xs">{asset?.name ?? f.asset_id}</DataTableCell>
                  <DataTableCell className="text-xs text-muted">
                    {formatRankMovement(f.rank_movement)}
                  </DataTableCell>
                  <DataTableCell className="text-xs capitalize">
                    {f.remediation_status.replace("_", " ")}
                  </DataTableCell>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      )}

      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Showing {pageRows.length} of {filtered.length} findings (Page {safePage} / {totalPages})
        </span>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      {/* Create Finding Modal */}
      <Modal
        open={createOpen}
        title="Add Manual / Scanner Finding (Demo)"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateSubmit} className="space-y-3 text-sm">
          <Select
            id="new-finding-type"
            label="Finding Type"
            value={newType}
            onChange={(e) => setNewType(e.target.value as "cve" | "non_cve")}
            options={[
              { value: "non_cve", label: "Manual Pentest (Non-CVE)" },
              { value: "cve", label: "CVE Finding" },
            ]}
          />
          <div>
            <label htmlFor="new-finding-title" className="block text-xs font-medium text-muted">
              Title
            </label>
            <input
              id="new-finding-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
              placeholder="e.g., Privilege escalation via JWT alg=none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {newType === "cve" && (
              <div>
                <label htmlFor="new-cve" className="block text-xs font-medium text-muted">
                  CVE ID
                </label>
                <input
                  id="new-cve"
                  value={newCve}
                  onChange={(e) => setNewCve(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
                  placeholder="CVE-2026-0001"
                />
              </div>
            )}
            <div>
              <label htmlFor="new-cwe" className="block text-xs font-medium text-muted">
                CWE ID
              </label>
              <input
                id="new-cwe"
                value={newCwe}
                onChange={(e) => setNewCwe(e.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-cvss" className="block text-xs font-medium text-muted">
                CVSS (optional)
              </label>
              <input
                id="new-cvss"
                value={newCvss}
                onChange={(e) => setNewCvss(e.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
              />
            </div>
          </div>
          <Select
            id="new-asset"
            label="Affected Asset"
            value={newAssetId}
            onChange={(e) => setNewAssetId(e.target.value)}
            options={assets.map((a) => ({ value: a.asset_id, label: a.name }))}
          />
          <div>
            <label htmlFor="new-desc" className="block text-xs font-medium text-muted">
              Description
            </label>
            <textarea
              id="new-desc"
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
            />
          </div>
          {createErr && <p className="text-xs text-severity-critical">{createErr}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Finding
            </Button>
          </div>
        </form>
      </Modal>

      {/* Import CSV / JSON Modal */}
      <Modal
        open={importOpen}
        title="Import Findings (CSV / JSON Validator)"
        onClose={() => setImportOpen(false)}
      >
        <form onSubmit={handleImportSubmit} className="space-y-3 text-sm">
          <Select
            id="import-format"
            label="Format"
            value={importFormat}
            onChange={(e) => setImportFormat(e.target.value as "csv" | "json")}
            options={[
              { value: "csv", label: "CSV" },
              { value: "json", label: "JSON Array" },
            ]}
          />
          <div>
            <label htmlFor="import-payload" className="block text-xs font-medium text-muted">
              Paste CSV or JSON Payload
            </label>
            <textarea
              id="import-payload"
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-surface p-2.5 font-mono text-xs"
            />
          </div>
          {importErrors.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-severity-critical-soft p-2.5 text-xs text-severity-critical">
              {importErrors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setImportOpen(false)}>
              Close
            </Button>
            <Button type="submit" size="sm">
              Validate & Import
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
