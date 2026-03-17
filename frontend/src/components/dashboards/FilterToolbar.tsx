import { useEffect, useState } from "react";

import type { DashboardFilters } from "@/lib/dashboards/api";

type FilterToolbarProps = {
  value: DashboardFilters;
  onChange: (filters: DashboardFilters) => void;
};

const defaultFilters: DashboardFilters = {};

export function FilterToolbar({ value, onChange }: FilterToolbarProps) {
  const [filters, setFilters] = useState<DashboardFilters>(value);

  useEffect(() => {
    setFilters(value);
  }, [value]);

  return (
    <section className="grid gap-3 rounded-2xl border border-border bg-white p-4 shadow-soft md:grid-cols-2 xl:grid-cols-5">
      <input
        type="date"
        value={filters.fromDate ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, fromDate: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm outline-none ring-0"
      />
      <input
        type="date"
        value={filters.toDate ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, toDate: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm outline-none ring-0"
      />
      <input
        placeholder="Branch Id"
        value={filters.branchId ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, branchId: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm outline-none ring-0"
      />
      <input
        placeholder="Region Id"
        value={filters.regionId ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, regionId: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm outline-none ring-0"
      />
      <input
        placeholder="Severity / Status / Owner"
        value={filters.severity ?? filters.status ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, severity: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm outline-none ring-0"
      />

      <div className="md:col-span-2 xl:col-span-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onChange(filters)}
          className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white"
        >
          Apply Filters
        </button>
        <button
          type="button"
          onClick={() => {
            setFilters(defaultFilters);
            onChange(defaultFilters);
          }}
          className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-slate-700"
        >
          Reset
        </button>
      </div>
    </section>
  );
}
