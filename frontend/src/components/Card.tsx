import React from "react";

export interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = "" }) => (
  <div
    className={`rounded-xl border border-line bg-surface shadow-card ${className}`}
  >
    {children}
  </div>
);

export interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  title,
  subtitle,
  action,
}) => (
  <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
    <div>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const CardContent: React.FC<CardProps> = ({ children, className = "" }) => (
  <div className={`p-5 ${className}`}>{children}</div>
);
