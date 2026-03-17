import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { CapaForm } from "@/components/capas/CapaForm";
import { createCapa, getCapas } from "@/lib/capas/api";

export function CapaListPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);

  const capasQuery = useQuery({
    queryKey: ["capas", search, status, overdueOnly],
    queryFn: () => getCapas({ page: 1, pageSize: 50, search: search || undefined, status: status || undefined, overdueOnly })
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => createCapa(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["capas"] });
      await queryClient.invalidateQueries({ queryKey: ["capa-dashboard"] });
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CAPA Management"
        title="CAPA Register"
        description="Create corrective actions from observations, monitor pendency, manage extensions, and enforce audit-validated closure."
      />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by CAPA no, observation, action plan" className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
            <option value="">All statuses</option>
            {["OPEN", "IN_PROGRESS", "EXTENSION_REQUESTED", "EXTENSION_APPROVED", "CLOSURE_SUBMITTED", "VALIDATED", "CLOSED", "REOPENED"].map((item) => (
              <option key={item} value={item}>
                {item.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-3 rounded-xl border border-border px-4 text-sm text-slate-700">
            <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)} />
            Overdue only
          </label>
        </div>
      </section>

      <CapaForm submitLabel="Create CAPA" isSubmitting={createMutation.isPending} onSubmit={(payload) => createMutation.mutate(payload)} />

      <DataTable
        title="CAPA Register"
        rowKey={(row) => row.id}
        data={capasQuery.data?.data ?? []}
        isLoading={capasQuery.isLoading}
        error={capasQuery.error instanceof Error ? capasQuery.error.message : null}
        emptyMessage="No CAPA records available."
        columns={[
          { key: "capaNo", header: "CAPA No" },
          {
            key: "observation",
            header: "Observation",
            render: (row) => (
              <Link to={`/capas/${row.id}`} className="font-medium text-blue-700 hover:text-blue-800">
                {row.observation.observationNo} | {row.observation.title}
              </Link>
            )
          },
          { key: "owner", header: "Owner", render: (row) => row.actionOwner.fullName },
          { key: "branch", header: "Branch", render: (row) => row.linkedBranch.branchName },
          { key: "completion", header: "% Complete", render: (row) => `${row.completionPercent}%` },
          { key: "ageing", header: "Ageing", render: (row) => `${row.ageingDays} days` },
          {
            key: "overdue",
            header: "Overdue",
            render: (row) => (
              <StatusBadge label={row.isOverdue ? "Overdue" : "On Track"} variant={row.isOverdue ? "danger" : "success"} />
            )
          },
          {
            key: "status",
            header: "Status",
            render: (row) => <StatusBadge label={row.status.replace(/_/g, " ")} variant={row.status === "CLOSED" ? "success" : "warning"} />
          }
        ]}
      />
    </div>
  );
}
