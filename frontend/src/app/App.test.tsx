import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { describe, expect, it } from "vitest";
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
  ErrorState,
  IconButton,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  Skeleton,
  Tabs,
  Toast,
  Tooltip,
} from "../components";
import { MAIN_NAV_ITEMS } from "../config/navigation";
import { ThemeProvider } from "../config/theme";
import { AppRoutes } from "../routes/AppRoutes";
import { MockDataProvider } from "../test/mockStore";

const REQUIRED_ROUTES = [
  "/login",
  "/overview",
  "/findings",
  "/findings/FND-001",
  "/engagements",
  "/engagements/ENG-2026-01",
  "/assets",
  "/assets/AST-01",
  "/attack-graph",
  "/analytics",
  "/explanations",
  "/data-sources",
  "/models",
  "/reports",
  "/settings",
];

function renderRoute(path: string): string {
  return renderToStaticMarkup(
    <ThemeProvider>
      <MockDataProvider>
        <StaticRouter location={path}>
          <AppRoutes />
        </StaticRouter>
      </MockDataProvider>
    </ThemeProvider>,
  );
}

describe("Phase 2 Mock-Backed Application & Design System", () => {
  it("renders every required product route cleanly with Demo Mode indicators", () => {
    for (const route of REQUIRED_ROUTES) {
      const html = renderRoute(route);
      expect(html.length).toBeGreaterThan(0);
      expect(html).not.toContain("Page not found");
      expect(html).toContain("Demo");
    }
  });

  it("renders key Phase 2 domain pages with realistic mock content", () => {
    expect(renderRoute("/overview")).toContain("Findings Prioritization Overview");
    expect(renderRoute("/engagements/ENG-2026-01")).toContain("Biggest Rank Movements");
    expect(renderRoute("/assets/AST-02")).toContain("Enterprise Identity Provider");
    expect(renderRoute("/attack-graph")).toContain("Highlight Crown-Jewel Paths Only");
    expect(renderRoute("/analytics")).toContain("Historical snapshots unavailable in single demo export");
    expect(renderRoute("/explanations")).toContain("Deterministic SSVC");
    expect(renderRoute("/data-sources")).toContain("Sync Disabled (Demo Mode)");
    expect(renderRoute("/models")).toContain("vulnprio-stage2a-lgbm");
    expect(renderRoute("/reports")).toContain("Export PDF (Pending)");
    expect(renderRoute("/settings")).toContain("Acme Financial Corp");
  });

  it("highlights the active route in the sidebar navigation", () => {
    const html = renderRoute("/findings");
    expect(html).toContain('href="/findings"');
    expect(html).toContain('aria-current="page"');
    expect(MAIN_NAV_ITEMS).toHaveLength(11);
  });

  it("renders all shared domain-agnostic UI primitives with accessible attributes", () => {
    const html = renderToStaticMarkup(
      <div>
        <PageHeader title="Test Header" subtitle="Sub" actions={<Button>Save</Button>} />
        <IconButton label="Refresh">R</IconButton>
        <Badge tone="critical">Critical</Badge>
        <Card>
          <CardHeader title="Card Title" />
          <CardContent>Body</CardContent>
        </Card>
        <DataTable caption="Sample table">
          <DataTableHead>
            <DataTableRow>
              <DataTableCell asHeader>Col</DataTableCell>
            </DataTableRow>
          </DataTableHead>
          <DataTableBody>
            <DataTableRow selected>
              <DataTableCell>Val</DataTableCell>
            </DataTableRow>
          </DataTableBody>
        </DataTable>
        <Select
          id="sel"
          label="Filter"
          options={[{ value: "all", label: "All" }]}
          defaultValue="all"
        />
        <SearchInput id="q" value="cve" onChange={() => undefined} />
        <Tabs
          items={[{ id: "a", label: "Tab A" }]}
          activeId="a"
          onChange={() => undefined}
        />
        <Modal open title="Confirm" onClose={() => undefined}>
          Modal body
        </Modal>
        <Tooltip content="Helpful tip">
          <span>Target</span>
        </Tooltip>
        <Toast tone="success" message="Saved" />
        <Skeleton />
        <EmptyState title="Empty" description="No items" />
        <ErrorState message="Failed" />
      </div>,
    );

    expect(html).toContain("Test Header");
    expect(html).toContain('aria-label="Refresh"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="dialog"');
    expect(html).toContain('role="tooltip"');
    expect(html).toContain('role="status"');
    expect(html).toContain('role="alert"');
  });
});
