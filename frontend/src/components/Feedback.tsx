import React from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "./Button";

export const Skeleton: React.FC<{ className?: string }> = ({
  className = "h-4 w-full",
}) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-md bg-slate-200 dark:bg-slate-700 ${className}`}
  />
);

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center">
    <Inbox className="h-8 w-8 text-muted" aria-hidden="true" />
    <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
    <p className="mt-1 max-w-md text-xs text-muted">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Unable to load view",
  message,
  onRetry,
}) => (
  <div
    role="alert"
    className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-severity-critical-soft px-6 py-8 text-center dark:border-red-900"
  >
    <AlertTriangle className="h-7 w-7 text-severity-critical" aria-hidden="true" />
    <h3 className="mt-2.5 text-sm font-semibold text-ink">{title}</h3>
    <p className="mt-1 max-w-md text-xs text-muted">{message}</p>
    {onRetry && (
      <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
        Retry
      </Button>
    )}
  </div>
);
