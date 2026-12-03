import React from "react";

export interface DataTableProps {
  children: React.ReactNode;
  caption?: string;
  className?: string;
}

export const DataTable: React.FC<DataTableProps> = ({
  children,
  caption,
  className = "",
}) => (
  <div className={`overflow-x-auto rounded-xl border border-line bg-surface shadow-card ${className}`}>
    <table className="w-full border-collapse text-left text-sm">
      {caption && <caption className="sr-only">{caption}</caption>}
      {children}
    </table>
  </div>
);

export const DataTableHead: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <thead className="border-b border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
    {children}
  </thead>
);

export const DataTableBody: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <tbody className="divide-y divide-line">{children}</tbody>
);

export interface DataTableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  selected?: boolean;
}

export const DataTableRow: React.FC<DataTableRowProps> = ({
  selected = false,
  className = "",
  children,
  ...props
}) => (
  <tr
    className={`transition-colors hover:bg-canvas/70 ${selected ? "bg-accent-soft/60" : ""} ${className}`}
    {...props}
  >
    {children}
  </tr>
);

export interface DataTableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  asHeader?: boolean;
}

export const DataTableCell: React.FC<DataTableCellProps> = ({
  asHeader = false,
  className = "",
  children,
  ...props
}) => {
  if (asHeader) {
    return (
      <th scope="col" className={`px-4 py-3 font-semibold ${className}`} {...props}>
        {children}
      </th>
    );
  }
  return (
    <td className={`px-4 py-3 text-ink ${className}`} {...props}>
      {children}
    </td>
  );
};
