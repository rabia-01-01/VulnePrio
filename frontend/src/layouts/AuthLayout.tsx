import React from "react";
import { Shield } from "lucide-react";
import { Outlet } from "react-router-dom";

export const AuthLayout: React.FC = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink">
    <div className="mb-6 flex items-center gap-2">
      <Shield className="h-6 w-6 text-accent" aria-hidden="true" />
      <span className="text-lg font-bold tracking-tight">VulnPrio</span>
    </div>
    <main className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-card">
      <Outlet />
    </main>
  </div>
);
