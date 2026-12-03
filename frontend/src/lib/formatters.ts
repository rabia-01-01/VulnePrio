import type { BadgeTone } from "../components";

export type PriorityBand = "Critical" | "High" | "Medium" | "Low";
export type FindingType = "cve" | "non_cve";
export type RemediationStatus =
  | "open"
  | "in_progress"
  | "mitigated"
  | "resolved"
  | "accepted_risk"
  | "false_positive";

export type SSVCDecisionLabel = "Act" | "Attend" | "Track";

export interface SignalFormatOptions {
  applicable?: boolean;
  decimals?: number;
}

/**
 * Preserve strict Null vs. Zero vs. Not Applicable semantics in the UI.
 */
export function formatSignalValue(
  value: number | boolean | string | null | undefined,
  options: SignalFormatOptions = {},
): string {
  const { applicable = true, decimals } = options;
  if (!applicable) return "Not Applicable";
  if (value === null || value === undefined || value === "") return "Not Available";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    return decimals !== undefined ? value.toFixed(decimals) : String(value);
  }
  return value;
}

export function priorityToBadgeTone(priority: PriorityBand | null | undefined): BadgeTone {
  switch (priority) {
    case "Critical":
      return "critical";
    case "High":
      return "high";
    case "Medium":
      return "medium";
    case "Low":
      return "low";
    default:
      return "neutral";
  }
}

export function ssvcToBadgeTone(label: SSVCDecisionLabel): BadgeTone {
  if (label === "Act") return "critical";
  if (label === "Attend") return "high";
  return "accent";
}

export function formatRankMovement(delta: number): string {
  if (delta > 0) return `+${delta} up`;
  if (delta < 0) return `${Math.abs(delta)} down`;
  return "No change";
}

function escapeCsvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsvString(
  headers: string[],
  rows: Array<Array<unknown>>,
): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return [headerLine, ...dataLines].join("\n");
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
