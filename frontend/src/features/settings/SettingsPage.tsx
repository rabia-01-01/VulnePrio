import React from "react";
import { Badge, Button, Card, CardContent, CardHeader, PageHeader, Select } from "../../components";
import { useTheme } from "../../config/theme";
import { type DemoRole, useMockData } from "../../test/mockStore";

export const SettingsPage: React.FC = () => {
  const { organizationName, demoRole, setDemoRole, demoUserEmail } = useMockData();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Access Profile"
        subtitle="Demo workspace preferences, role simulation, and system configuration placeholders"
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="User Profile & Demo Role" subtitle="Simulates RBAC visibility in Demo Mode" />
          <CardContent className="space-y-3 text-xs">
            <div>
              <p className="text-muted">Organization</p>
              <p className="font-semibold text-ink">{organizationName}</p>
            </div>
            <div>
              <p className="text-muted">Signed-in Demo Account</p>
              <p className="font-mono text-ink">{demoUserEmail}</p>
            </div>
            <Select
              id="settings-role-select"
              label="Active Demo Role"
              value={demoRole}
              onChange={(e) => setDemoRole(e.target.value as DemoRole)}
              options={[
                { value: "admin", label: "System Administrator (admin)" },
                { value: "analyst", label: "Security Analyst (analyst)" },
                { value: "pentester", label: "Penetration Tester (pentester)" },
                { value: "ml_engineer", label: "ML Engineer (ml_engineer)" },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Display & System Configuration" subtitle="Client preferences + backend placeholders" />
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-ink">Color Theme</p>
                <p className="text-muted">Current: {theme}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={toggleTheme}>
                Toggle Light / Dark
              </Button>
            </div>

            <div className="space-y-2 border-t border-line pt-3">
              <div className="flex items-center justify-between">
                <span className="text-muted">Analytical Store</span>
                <Badge tone="accent">DuckDB (Phase 4)</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">LLM Narration Privacy</span>
                <Badge tone="low">External Disabled by Default</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
