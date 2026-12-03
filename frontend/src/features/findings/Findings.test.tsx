import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { describe, expect, it } from "vitest";
import { ThemeProvider } from "../../config/theme";
import { AppRoutes } from "../../routes/AppRoutes";
import { MockDataProvider, parseAndImportFindingsPayload } from "../../test/mockStore";

function renderPath(path: string): string {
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

describe("Findings module & import validation", () => {
  it("renders unified CVE and non-CVE rows with Null vs Zero vs N/A distinction", () => {
    const html = renderPath("/findings");
    expect(html).toContain("Unified Findings Queue");
    expect(html).toContain("CVE-2024-21626");
    expect(html).toContain("IDOR in Billing Invoice Export Endpoint");
    expect(html).toContain("Not Applicable");

    const missingCvssDetail = renderPath("/findings/FND-004");
    expect(missingCvssDetail).toContain("Missing MFA Enforcement on Legacy SAML Fallback Route");
    expect(missingCvssDetail).toContain("Not Available");
    expect(missingCvssDetail).toContain("Not Applicable");
  });

  it("renders an explicit empty state for an unknown finding ID", () => {
    const html = renderPath("/findings/DOES-NOT-EXIST");
    expect(html).toContain("Finding not found");
  });

  it("validates CSV and JSON finding imports and reports row-level errors", () => {
    const csvOk = parseAndImportFindingsPayload(
      "title,cwe_id,cvss_base_score,description\nAdmin Auth Bypass,CWE-287,8.4,Manual check\n,CWE-79,5.0,Missing title",
      "csv",
      "ENG-2026-01",
      "AST-01",
    );
    expect(csvOk.findings).toHaveLength(1);
    expect(csvOk.findings[0].finding_type).toBe("non_cve");
    expect(csvOk.errors).toEqual(["Row 2: missing required 'title'."]);

    const badJson = parseAndImportFindingsPayload("{not-valid", "json", "ENG-2026-01", "AST-01");
    expect(badJson.findings).toHaveLength(0);
    expect(badJson.errors).toEqual(["Invalid JSON syntax."]);

    const badCvss = parseAndImportFindingsPayload(
      JSON.stringify([{ title: "Bad Score", cvss_base_score: 15 }]),
      "json",
      "ENG-2026-01",
      "AST-01",
    );
    expect(badCvss.findings).toHaveLength(0);
    expect(badCvss.errors).toEqual(["Row 1: cvss_base_score must be between 0 and 10."]);
  });
});
