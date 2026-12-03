import React from "react";

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  items,
  activeId,
  onChange,
  className = "",
}) => (
  <div
    role="tablist"
    className={`inline-flex gap-1 rounded-lg border border-line bg-canvas p-1 ${className}`}
  >
    {items.map((item) => {
      const active = item.id === activeId;
      return (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(item.id)}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            active
              ? "bg-surface text-ink shadow-subtle"
              : "text-muted hover:text-ink"
          }`}
        >
          {item.label}
        </button>
      );
    })}
  </div>
);
