import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-accent text-white hover:bg-blue-700 border-transparent",
  secondary: "bg-surface text-ink border-line hover:bg-slate-50 dark:hover:bg-slate-800",
  ghost: "bg-transparent text-muted border-transparent hover:bg-slate-100 dark:hover:bg-slate-800",
  danger: "bg-severity-critical text-white hover:bg-red-700 border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-3.5 py-2 text-sm",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  leftIcon,
  className = "",
  type = "button",
  children,
  ...props
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    {...props}
  >
    {leftIcon}
    {children}
  </button>
);

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const IconButton: React.FC<IconButtonProps> = ({
  label,
  variant = "ghost",
  size = "sm",
  className = "",
  type = "button",
  children,
  ...props
}) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={`inline-flex items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${size === "sm" ? "h-8 w-8" : "h-9 w-9"} ${className}`}
    {...props}
  >
    {children}
  </button>
);
