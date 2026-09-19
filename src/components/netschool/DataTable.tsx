import { ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  loading,
  emptyMessage = "Nenhum registro cadastrado ainda.",
  actions,
  sortKey,
  onSort,
  sortAsc,
}: {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean | undefined;
  emptyMessage?: string | undefined;
  actions?: ((row: T) => ReactNode) | undefined;
  sortKey?: string | undefined;
  sortAsc?: boolean | undefined;
  onSort?: ((key: string) => void) | undefined;
}) {
  return (
    <div className="surface-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-secondary/70">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground",
                    onSort && "cursor-pointer select-none",
                    column.className,
                  )}
                  onClick={onSort ? () => onSort(column.key) : undefined}
                >
                  <span className="inline-flex items-center gap-1">
                    {column.header}
                    {onSort ? (
                      <ArrowUpDown
                        className={cn(
                          "size-3",
                          sortKey === column.key ? "text-brand" : "text-muted-foreground/50",
                        )}
                      />
                    ) : null}
                    {sortKey === column.key ? (
                      <span className="sr-only">{sortAsc ? "crescente" : "decrescente"}</span>
                    ) : null}
                  </span>
                </th>
              ))}
              {actions ? <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ações</th> : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-10 text-center text-muted-foreground">
                  Carregando dados...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-10 text-center text-muted-foreground">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t border-border hover:bg-secondary/40">
                  {columns.map((column) => (
                    <td key={column.key} className={cn("px-4 py-3 align-middle", column.className)}>
                      {column.render ? column.render(row) : ((row as any)[column.key] ?? "—")}
                    </td>
                  ))}
                  {actions ? <td className="px-4 py-3 text-right">{actions(row)}</td> : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
