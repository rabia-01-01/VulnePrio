import React from "react";

export type BadgeTone = "neutral" | "accent" | "critical" | "high" | "medium" | "low";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border-line bg-slate-100 text-ink dark:bg-slate-800",
  accent: "border-blue-200 bg-accent-soft text-accent dark:border-blue-800",
  critical: "border-red-200 bg-severity-critical-soft text-severity-critical dark:border-red-900",
  high: "border-orange-200 bg-severity-high-soft text-severity-high dark:border-orange-900",
  medium: "border-amber-200 bg-severity-medium-soft text-severity-medium dark:border-amber-900",
  low: "border-emerald-200 bg-severity-low-soft text-severity-low dark:border-emerald-900",
};

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  tone = "neutral",
  icon,
  children,
  className = "",
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
  >
    {icon}
    {children}
  </span>
);
