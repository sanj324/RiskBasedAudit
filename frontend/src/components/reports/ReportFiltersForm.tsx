import { useState } from "react";

import type { ReportFilters } from "@/lib/reports/api";

type ReportFiltersFormProps = {
  value: ReportFilters;
  onChange: (filters: ReportFilters) => void;
};

export function ReportFiltersForm({ value, onChange }: ReportFiltersFormProps) {
  const [filters, setFilters] = useState<ReportFilters>(value);

  return (
    <section className="grid gap-3 rounded-2xl border border-border bg-white p-4 shadow-soft md:grid-cols-2 xl:grid-cols-4">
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
      <input
        placeholder="Region Id"
        value={filters.regionId ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, regionId: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        placeholder="Severity"
        value={filters.severity ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, severity: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        placeholder="Status"
        value={filters.status ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        placeholder="Owner User Id"
        value={filters.ownerUserId ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, ownerUserId: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />
      <input
        placeholder="Reviewer User Id"
        value={filters.reviewerUserId ?? ""}
        onChange={(event) => setFilters((current) => ({ ...current, reviewerUserId: event.target.value || undefined }))}
        className="rounded-xl border border-border px-3 py-2 text-sm"
      />

      <div className="xl:col-span-4 flex gap-3">
        <button
          type="button"
          onClick={() => onChange(filters)}
          className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white"
        >
          Apply Parameters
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
