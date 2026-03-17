import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ObservationForm } from "@/components/observations/ObservationForm";
import { getBranches } from "@/lib/branch/api";
import { createObservation, getObservations } from "@/lib/observations/api";
import { useAuthStore } from "@/store/authStore";

export function ObservationRegisterPage() {
  const queryClient = useQueryClient();
  const canCreate = useAuthStore((state) => state.hasPermission("observation.create"));
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [branchId, setBranchId] = useState("");

  const observationsQuery = useQuery({
    queryKey: ["observations", search, status, branchId],
    queryFn: () =>
      getObservations({
        page: 1,
        pageSize: 50,
        search: search || undefined,
        status: status || undefined,
        branchId: branchId || undefined
      })
  });

  const branchesQuery = useQuery({
    queryKey: ["observation-filter-branches"],
    queryFn: () => getBranches({ page: 1, pageSize: 100 })
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => createObservation(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["observations"] });
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Observation Management"
        title="Observation Register"
        description="Track findings across internal and EDP audits with branch linkage, review workflow, management responses, and closure verification."
      />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title, number, branch, department"
            className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          >
            <option value="">All statuses</option>
            {[
              "DRAFT",
              "REVIEWED",
              "APPROVED",
              "ISSUED",
              "RESPONSE_RECEIVED",
              "ACCEPTED",
              "CAPA_IN_PROGRESS",
              "CLOSURE_SUBMITTED",
              "VERIFIED",
              "CLOSED",
              "REOPENED"
            ].map((item) => (
              <option key={item} value={item}>
                {item.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <select
            value={branchId}
            onChange={(event) => setBranchId(event.target.value)}
            className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          >
            <option value="">All branches</option>
            {(branchesQuery.data?.data ?? []).map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.branchCode} | {branch.branchName}
              </option>
            ))}
          </select>
        </div>
      </section>

      {canCreate ? (
        <ObservationForm
          submitLabel="Create Observation"
          isSubmitting={createMutation.isPending}
          onSubmit={(payload) => createMutation.mutate(payload)}
        />
      ) : null}

      <DataTable
        title="Observation Register"
        rowKey={(row) => row.id}
        data={observationsQuery.data?.data ?? []}
        isLoading={observationsQuery.isLoading}
        error={observationsQuery.error instanceof Error ? observationsQuery.error.message : null}
        emptyMessage="No observations are available."
        columns={[
          { key: "observationNo", header: "Observation No" },
          {
            key: "title",
            header: "Title",
            render: (row) => (
              <Link className="font-medium text-blue-700 hover:text-blue-800" to={`/observations/${row.id}`}>
                {row.title}
              </Link>
            )
          },
          {
            key: "audit",
            header: "Linked Audit",
            render: (row) => row.internalAuditExecution?.auditNo ?? row.edpAuditExecution?.auditNo ?? "-"
          },
          {
            key: "branch",
            header: "Branch",
            render: (row) => row.linkedBranch?.branchName ?? "-"
          },
          {
            key: "severity",
            header: "Severity",
            render: (row) => (
              <StatusBadge
                label={row.severity}
                variant={
                  row.severity === "CRITICAL" || row.severity === "HIGH"
                    ? "danger"
                    : row.severity === "MEDIUM"
                      ? "warning"
                      : "info"
                }
              />
            )
          },
          { key: "department", header: "Department" },
          { key: "owner", header: "Owner", render: (row) => row.owner?.fullName ?? row.ownerUserId ?? "-" },
          {
            key: "status",
            header: "Lifecycle",
            render: (row) => (
              <StatusBadge
                label={row.status.replace(/_/g, " ")}
                variant={row.status === "CLOSED" ? "success" : row.status === "REOPENED" ? "danger" : "warning"}
              />
            )
          }
        ]}
      />
    </div>
  );
}
