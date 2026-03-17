import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

type Column<T> = {
  key: keyof T | string;
  header: string;
  render?: (row: T) => ReactNode;
  className?: string;
};

type DataTableProps<T> = {
  title?: string;
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  rowKey: (row: T) => string;
};

export function DataTable<T>({
  title,
  columns,
  data,
  isLoading = false,
  error,
  emptyMessage = "No records available.",
  rowKey
}: DataTableProps<T>) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      {title ? (
        <div className="border-b border-border px-5 py-4">
          <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">{title}</h3>
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex items-center justify-center gap-3 px-6 py-12 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading records...</span>
        </div>
      ) : error ? (
        <div className="px-6 py-12 text-center text-sm text-red-600">{error}</div>
      ) : data.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">{emptyMessage}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-slate-50">
              <tr>
                {columns.map((column) => (
                  <th
                    key={String(column.key)}
                    className={cn(
                      "whitespace-nowrap px-5 py-3 text-left font-semibold text-slate-600",
                      column.className
                    )}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {data.map((row) => (
                <tr key={rowKey(row)} className="hover:bg-slate-50">
                  {columns.map((column) => (
                    <td key={String(column.key)} className="px-5 py-4 text-slate-700">
                      {column.render
                        ? column.render(row)
                        : String((row as Record<string, unknown>)[String(column.key)] ?? "-")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
