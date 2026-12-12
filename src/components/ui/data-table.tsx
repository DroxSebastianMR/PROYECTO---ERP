import { useState } from "react";
import { TABLE_PAGE_SIZE } from "@/lib/table-pagination";
import { TablePagination } from "@/components/ui/table-pagination";
import type { Key, ReactNode } from "react";
import { cn } from "@/lib/utils";

type TableColumn<Row> = {
  label: string;
  align?: "right";
  className?: string;
  render: (row: Row) => ReactNode;
};

export const DataTable = <Row,>({
  label,
  rows,
  columns,
  rowKey,
  emptyMessage,
  className,
}: {
  label: string;
  rows: readonly Row[];
  columns: readonly TableColumn<Row>[];
  rowKey: (row: Row) => Key;
  emptyMessage: string;
  className?: string;
}) => {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const offset = (currentPage - 1) * TABLE_PAGE_SIZE;
  return (
    <>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
        <table className={cn("w-full text-left text-sm", className)}>
          <thead className="border-y border-line bg-surface-muted text-muted">
            <tr>
              {columns.map(({ label: heading, align }) => (
                <th
                  key={heading}
                  scope="col"
                  className={cn("px-4 py-3 font-medium", align === "right" && "text-right")}
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.slice(offset, offset + TABLE_PAGE_SIZE).map((row) => (
              <tr key={rowKey(row)} className="hover:bg-canvas">
                {columns.map(({ label: heading, align, className: cellClass, render }) => (
                  <td
                    key={heading}
                    className={cn("px-4 py-3", align === "right" && "text-right", cellClass)}
                  >
                    {render(row)}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-muted">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <TablePagination page={currentPage} pageCount={pageCount} setPage={setPage} />
      )}
    </>
  );
};
