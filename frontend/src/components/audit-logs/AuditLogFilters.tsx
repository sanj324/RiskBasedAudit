import { useState } from "react";

import type { AuditLogFilters } from "@/lib/audit-logs/api";

type AuditLogFiltersProps = {
  value: AuditLogFilters;
  onChange: (filters: AuditLogFilters) => void;
};

export function AuditLogFilters({ value, onChange }: AuditLogFiltersProps) {
  const [filters, setFilters] = useState<AuditLogFilters>(value);

  return (
    <section className="grid gap-3 rounded-2xl border border-border bg-white p-4 shadow-soft md:grid-cols-2 xl:grid-cols-4">
      <input
        placeholder="User Id"
        value={filters.userId ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, userId: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        placeholder="Action"
        value={filters.action ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, action: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        placeholder="Entity Type"
        value={filters.entityType ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, entityType: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        placeholder="Entity Id"
        value={filters.entityId ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, entityId: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        type="date"
        value={filters.fromDate ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, fromDate: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        type="date"
        value={filters.toDate ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, toDate: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        placeholder="Branch Id"
        value={filters.branchId ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, branchId: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <select
        value={filters.success ?? ""}
        onChange={(event) =>
          setFilters((current) => ({
            ...current,
            success: event.target.value ? (event.target.value as "true" | "false") : undefined
          }))
        }
        className="rounded-xl border border-border px-3 py-2 text-sm"
      >
        <option value="">All Outcomes</option>
        <option value="true">Success</option>
        <option value="false">Failure</option>
      </select>

      <div className="xl:col-span-4 flex gap-3">
        <button
          type="button"
          onClick={() => onChange(filters)}
          className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white"
        >
          Search Logs
        </button>
        <button
          type="button"
          onClick={() => {
            setFilters({});
            onChange({});
          }}
          className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-slate-700"
        >
          Reset
        </button>
      </div>
    </section>
  );
}
