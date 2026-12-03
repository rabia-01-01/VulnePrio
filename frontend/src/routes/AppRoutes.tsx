import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { EmptyState } from "../components";
import { AnalyticsPage } from "../features/analytics/AnalyticsPage";
import { AssetDetailPage, AssetsPage } from "../features/assets/AssetsPage";
import { AttackGraphPage } from "../features/attack-graph/AttackGraphPage";
import { LoginPage } from "../features/auth/LoginPage";
import { DataSourcesPage } from "../features/data-sources/DataSourcesPage";
import { EngagementDetailPage, EngagementsPage } from "../features/engagements/EngagementsPage";
import { ExplanationsPage } from "../features/explanations/ExplanationsPage";
import { FindingDetailPage } from "../features/findings/FindingDetailPage";
import { FindingsPage } from "../features/findings/FindingsPage";
import { ModelsPage } from "../features/models/ModelsPage";
import { OverviewPage } from "../features/overview/OverviewPage";
import { ReportsPage } from "../features/reports/ReportsPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { AppShell } from "../layouts/AppShell";
import { AuthLayout } from "../layouts/AuthLayout";

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route element={<AuthLayout />}>
      <Route path="/login" element={<LoginPage />} />
    </Route>

    <Route element={<AppShell />}>
      <Route path="/" element={<Navigate to="/overview" replace />} />
      <Route path="/overview" element={<OverviewPage />} />
      <Route path="/findings" element={<FindingsPage />} />
      <Route path="/findings/:id" element={<FindingDetailPage />} />
      <Route path="/engagements" element={<EngagementsPage />} />
      <Route path="/engagements/:id" element={<EngagementDetailPage />} />
      <Route path="/assets" element={<AssetsPage />} />
      <Route path="/assets/:id" element={<AssetDetailPage />} />
      <Route path="/attack-graph" element={<AttackGraphPage />} />
      <Route path="/analytics" element={<AnalyticsPage />} />
      <Route path="/explanations" element={<ExplanationsPage />} />
      <Route path="/data-sources" element={<DataSourcesPage />} />
      <Route path="/models" element={<ModelsPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route
        path="*"
        element={
          <EmptyState
            title="Page not found"
            description="The requested route does not exist in VulnPrio."
          />
        }
      />
    </Route>
  </Routes>
);
