import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Brain,
  Database,
  FileText,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Server,
  Settings,
  ShieldAlert,
} from "lucide-react";

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { path: "/overview", label: "Overview", icon: LayoutDashboard },
  { path: "/findings", label: "Findings", icon: ShieldAlert },
  { path: "/engagements", label: "Engagements", icon: FolderKanban },
  { path: "/assets", label: "Assets", icon: Server },
  { path: "/attack-graph", label: "Attack Graph", icon: GitBranch },
  { path: "/analytics", label: "Risk Analytics", icon: BarChart3 },
  { path: "/explanations", label: "AI Explanations", icon: Brain },
  { path: "/data-sources", label: "Data Sources", icon: Database },
  { path: "/models", label: "ML Models", icon: Activity },
  { path: "/reports", label: "Reports", icon: FileText },
  { path: "/settings", label: "Settings", icon: Settings },
];

export const ROUTE_TITLES: Record<string, string> = {
  "/login": "Sign In",
  "/overview": "Overview",
  "/findings": "Findings",
  "/engagements": "Engagements",
  "/assets": "Assets",
  "/attack-graph": "Attack Graph",
  "/analytics": "Risk Analytics",
  "/explanations": "AI Explanations",
  "/data-sources": "Data Sources",
  "/models": "ML Models",
  "/reports": "Reports",
  "/settings": "Settings",
};
