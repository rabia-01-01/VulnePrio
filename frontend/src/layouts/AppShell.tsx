import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Shield,
  Sun,
  UserCircle2,
  X,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Badge, IconButton } from "../components";
import { MAIN_NAV_ITEMS, ROUTE_TITLES } from "../config/navigation";
import { useTheme } from "../config/theme";

function buildBreadcrumbs(pathname: string): string[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return ["Overview"];
  const basePath = `/${segments[0]}`;
  const baseLabel = ROUTE_TITLES[basePath] ?? segments[0];
  if (segments.length === 1) return [baseLabel];
  return [baseLabel, segments.slice(1).join(" / ")];
}

export const AppShell: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();

  const breadcrumbs = useMemo(() => buildBreadcrumbs(pathname), [pathname]);

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
      {MAIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setMobileOpen(false)}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:bg-surface hover:text-ink"
              } ${isCollapsed ? "justify-center" : ""}`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-1.5 focus:text-xs focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      {/* Desktop / tablet collapsible sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-line bg-sidebar transition-all md:flex ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-line px-3">
          <div className="flex items-center gap-2 overflow-hidden">
            <Shield className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            {!collapsed && <span className="truncate text-sm font-bold tracking-tight">VulnPrio</span>}
          </div>
          <IconButton
            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </IconButton>
        </div>

        {renderNavLinks(collapsed)}

        <div className="border-t border-line p-3">
          <div className={`flex items-center gap-2 ${collapsed ? "justify-center" : ""}`}>
            <UserCircle2 className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">Security Workspace</p>
                <p className="truncate text-[11px] text-muted">Phase 1 Shell</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-line bg-sidebar">
            <div className="flex h-14 items-center justify-between border-b border-line px-3">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-accent" aria-hidden="true" />
                <span className="text-sm font-bold">VulnPrio</span>
              </div>
              <IconButton label="Close menu" onClick={() => setMobileOpen(false)}>
                <X className="h-4 w-4" />
              </IconButton>
            </div>
            {renderNavLinks(false)}
          </aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-3 border-b border-line bg-surface px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <IconButton
              label="Open navigation menu"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </IconButton>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs">
              <span className="text-muted">VulnPrio</span>
              {breadcrumbs.map((crumb) => (
                <React.Fragment key={crumb}>
                  <span className="text-muted" aria-hidden="true">/</span>
                  <span className="truncate font-medium text-ink">{crumb}</span>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone="medium" className="hidden sm:inline-flex">
              Demo / Mock Mode
            </Badge>
            <Badge tone="neutral" className="hidden md:inline-flex">
              On-Premise
            </Badge>
            <IconButton
              label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
              onClick={toggleTheme}
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </IconButton>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
