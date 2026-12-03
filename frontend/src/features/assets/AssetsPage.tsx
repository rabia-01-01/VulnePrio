import React, { useMemo, useState } from "react";
import { Crown, Globe } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {
  Badge,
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
} from "../../components";
import { priorityToBadgeTone } from "../../lib/formatters";
import { useMockData } from "../../test/mockStore";

export const AssetsPage: React.FC = () => {
  const { assets, findings, activeEngagementId } = useMockData();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (activeEngagementId !== "ALL" && a.engagement_id !== activeEngagementId) return false;
      if (!q) return true;
      return `${a.name} ${a.asset_identifier} ${a.network_zone ?? ""}`.toLowerCase().includes(q);
    });
  }, [activeEngagementId, assets, query]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Asset Inventory"
        subtitle="Organizational context: criticality (1–5), exposure, and crown-jewel designation"
      />
      <SearchInput
        id="assets-search"
        value={query}
        onChange={setQuery}
        placeholder="Search assets by name, identifier, or zone..."
        className="w-full sm:w-80"
      />
      <DataTable caption="Asset inventory">
        <DataTableHead>
          <DataTableRow>
            <DataTableCell asHeader>Asset</DataTableCell>
            <DataTableCell asHeader>Environment</DataTableCell>
            <DataTableCell asHeader>Zone</DataTableCell>
            <DataTableCell asHeader>Criticality</DataTableCell>
            <DataTableCell asHeader>Exposure & Role</DataTableCell>
            <DataTableCell asHeader>Findings</DataTableCell>
          </DataTableRow>
        </DataTableHead>
        <DataTableBody>
          {filtered.map((a) => {
            const count = findings.filter((f) => f.asset_id === a.asset_id).length;
            return (
              <DataTableRow key={a.asset_id}>
                <DataTableCell>
                  <Link to={`/assets/${a.asset_id}`} className="font-medium text-accent hover:underline">
                    {a.name}
                  </Link>
                  <p className="font-mono text-xs text-muted">{a.asset_identifier}</p>
                </DataTableCell>
                <DataTableCell className="text-xs capitalize">{a.environment}</DataTableCell>
                <DataTableCell className="text-xs text-muted">{a.network_zone ?? "—"}</DataTableCell>
                <DataTableCell>
                  <Badge tone={a.criticality_rating >= 4 ? "high" : "neutral"}>
                    {a.criticality_rating} / 5
                  </Badge>
                </DataTableCell>
                <DataTableCell>
                  <div className="flex flex-wrap gap-1">
                    {a.internet_exposed && (
                      <Badge tone="critical" icon={<Globe className="h-3 w-3" />}>
                        Internet Exposed
                      </Badge>
                    )}
                    {a.is_crown_jewel && (
                      <Badge tone="accent" icon={<Crown className="h-3 w-3" />}>
                        Crown Jewel
                      </Badge>
                    )}
                    {!a.internet_exposed && !a.is_crown_jewel && (
                      <span className="text-xs text-muted">Internal</span>
                    )}
                  </div>
                </DataTableCell>
                <DataTableCell className="font-mono text-xs">{count}</DataTableCell>
              </DataTableRow>
            );
          })}
        </DataTableBody>
      </DataTable>
    </div>
  );
};

export const AssetDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { assets, findings } = useMockData();
  const asset = assets.find((a) => a.asset_id === id);

  if (!asset) {
    return <EmptyState title="Asset not found" description="Select an asset from the inventory." />;
  }

  const related = findings.filter((f) => f.asset_id === asset.asset_id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={asset.name}
        subtitle={`${asset.asset_identifier} · ${asset.operating_system ?? "OS unknown"} · ${asset.ip_address ?? "No IP"}`}
      />
      <Card>
        <CardHeader title="Associated Findings" subtitle={`${related.length} finding(s) linked to this asset`} />
        <CardContent className="space-y-2 text-xs">
          {related.map((f) => (
            <div key={f.finding_id} className="flex items-center justify-between border-b border-line pb-2 last:border-none">
              <Link to={`/findings/${f.finding_id}`} className="font-medium text-accent hover:underline">
                {f.title}
              </Link>
              <Badge tone={priorityToBadgeTone(f.priority)}>{f.priority ?? "Pending"}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
