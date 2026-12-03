import React, { useState } from "react";
import { Database, RefreshCw } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  PageHeader,
  Tooltip,
} from "../../components";
import { useMockData } from "../../test/mockStore";
import { ProviderCredentialsSection } from "./ProviderCredentialsSection";

const FEED_TONE = {
  healthy: "low",
  degraded: "medium",
  rate_limited: "high",
  unavailable: "critical",
} as const;

export const DataSourcesPage: React.FC = () => {
  const { dataSources, demoRole } = useMockData();
  const [showAdminKeys, setShowAdminKeys] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Threat-Intelligence Data Sources"
        subtitle="Feed health, freshness, and API key administration (Demo Fixtures)"
        actions={
          <div className="flex items-center gap-2">
            <Tooltip content="Live feed synchronization runs via backend workers in Phase 5+">
              <Button variant="secondary" size="sm" disabled leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
                Sync Disabled (Demo Mode)
              </Button>
            </Tooltip>
            <Button size="sm" onClick={() => setShowAdminKeys((s) => !s)}>
              {showAdminKeys ? "Hide Admin API Config" : "Admin API Config"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {dataSources.map((src) => (
          <Card key={src.source_id}>
            <CardHeader
              title={src.display_name}
              subtitle={`Freshness: ${src.freshness}`}
              action={<Badge tone={FEED_TONE[src.status]}>{src.status.replace("_", " ")}</Badge>}
            />
            <CardContent className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-muted">
                  <Database className="h-3.5 w-3.5" />
                  Records
                </span>
                <span className="font-mono font-semibold">{src.records_imported.toLocaleString()}</span>
              </div>
              <p className="text-muted">
                Last Sync: {src.last_sync_at ? new Date(src.last_sync_at).toLocaleString() : "Never"}
              </p>
              {src.error_details && (
                <p className="rounded-md bg-severity-critical-soft p-2 text-[11px] text-severity-critical">
                  {src.error_details}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {showAdminKeys && (
        <div className="rounded-xl border border-line bg-canvas p-4">
          <p className="mb-3 text-xs text-muted">
            Admin credential panel preview (role: <span className="font-semibold">{demoRole}</span>). Live requests require the Phase 3+ FastAPI server.
          </p>
          <ProviderCredentialsSection currentUserRole={demoRole} />
        </div>
      )}
    </div>
  );
};
