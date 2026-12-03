import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => (
  <span className="group relative inline-flex items-center">
    {children}
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-md group-hover:block group-focus-within:block"
    >
      {content}
    </span>
  </span>
);

export type ToastTone = "info" | "success" | "error";

export interface ToastProps {
  tone?: ToastTone;
  message: string;
  onDismiss?: () => void;
}

const TOAST_CLASSES: Record<ToastTone, string> = {
  info: "border-blue-200 bg-accent-soft text-ink",
  success: "border-emerald-200 bg-severity-low-soft text-ink",
  error: "border-red-200 bg-severity-critical-soft text-ink",
};

export const Toast: React.FC<ToastProps> = ({
  tone = "info",
  message,
  onDismiss,
}) => {
  const Icon =
    tone === "success" ? CheckCircle2 : tone === "error" ? AlertCircle : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium shadow-card ${TOAST_CLASSES[tone]}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded p-0.5 text-muted hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
