import React from "react";
import { Search, X } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
}

export const Select: React.FC<SelectProps> = ({
  label,
  id,
  options,
  className = "",
  ...props
}) => (
  <div className="flex flex-col gap-1">
    {label && (
      <label htmlFor={id} className="text-xs font-medium text-muted">
        {label}
      </label>
    )}
    <select
      id={id}
      className={`rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink transition-colors focus:border-accent ${className}`}
      {...props}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  label = "Search",
  placeholder = "Search...",
  id,
  className = "",
  ...props
}) => (
  <div className={`relative flex items-center ${className}`}>
    <label htmlFor={id} className="sr-only">
      {label}
    </label>
    <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted" aria-hidden="true" />
    <input
      id={id}
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-8 text-sm text-ink placeholder:text-muted focus:border-accent"
      {...props}
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange("")}
        aria-label="Clear search"
        className="absolute right-2 rounded p-0.5 text-muted hover:text-ink"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    )}
  </div>
);
