import React from 'react';

interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  className?: string;
}

interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  className?: string;
}

interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  className?: string;
}

interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  className?: string;
}

interface TableHeaderCellProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  className?: string;
}

interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  className?: string;
}

const Table: React.FC<TableProps> = ({ className = '', children, ...props }) => {
  const combinedStyles = `min-w-full divide-y divide-dark-border ${className}`;
  return (
    <div className="overflow-x-auto rounded-md border border-dark-border shadow-md">
      <table className={combinedStyles} {...props}>
        {children}
      </table>
    </div>
  );
};

const TableHeader: React.FC<TableHeaderProps> = ({ className = '', children, ...props }) => {
  const combinedStyles = `bg-dark-card ${className}`;
  return (
    <thead className={combinedStyles} {...props}>
      {children}
    </thead>
  );
};

const TableBody: React.FC<TableBodyProps> = ({ className = '', children, ...props }) => {
  const combinedStyles = `bg-dark-bg divide-y divide-dark-border ${className}`;
  return (
    <tbody className={combinedStyles} {...props}>
      {children}
    </tbody>
  );
};

const TableRow: React.FC<TableRowProps> = ({ className = '', children, ...props }) => {
  const combinedStyles = `hover:bg-dark-border ${className}`;
  return (
    <tr className={combinedStyles} {...props}>
      {children}
    </tr>
  );
};

const TableHeaderCell: React.FC<TableHeaderCellProps> = ({ className = '', children, ...props }) => {
  const combinedStyles = `px-6 py-3 text-left text-xs font-medium text-medium-text uppercase tracking-wider ${className}`;
  return (
    <th scope="col" className={combinedStyles} {...props}>
      {children}
    </th>
  );
};

const TableCell: React.FC<TableCellProps> = ({ className = '', children, ...props }) => {
  const combinedStyles = `px-6 py-4 text-sm text-light-text ${className}`;
  return (
    <td className={combinedStyles} {...props}>
      {children}
    </td>
  );
};

export { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell };
