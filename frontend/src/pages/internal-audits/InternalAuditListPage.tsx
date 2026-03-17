import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { createInternalAudit, getInternalAudits } from "@/lib/internal-audits/api";
import { useAuthStore } from "@/store/authStore";

export function InternalAuditListPage() {
  const queryClient = useQueryClient();
  const canCreate = useAuthStore((state) => state.hasPermission("audit.engagement.create"));
  const [annualPlanItemId, setAnnualPlanItemId] = useState("");
  const [checklistMasterId, setChecklistMasterId] = useState("");
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [scopeSummary, setScopeSummary] = useState("");

  const auditsQuery = useQuery({
    queryKey: ["internal-audits"],
    queryFn: () => getInternalAudits({ page: 1, pageSize: 20 })
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createInternalAudit({
        annualPlanItemId,
        checklistMasterId: checklistMasterId || null,
        title,
        objective,
        scopeSummary,
        assignments: []
      }),
    onSuccess: async () => {
      setAnnualPlanItemId("");
      setChecklistMasterId("");
      setTitle("");
      setObjective("");
      setScopeSummary("");
      await queryClient.invalidateQueries({ queryKey: ["internal-audits"] });
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Internal Audit Execution"
        title="Internal Audit Register"
        description="Launch internal audits from approved plan items, monitor execution status, review bottlenecks, and closure readiness."
      />

      {canCreate ? (
        <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-slate-950">Create Audit From Approved Plan</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <input
              value={annualPlanItemId}
              onChange={(event) => setAnnualPlanItemId(event.target.value)}
              placeholder="Approved plan item id"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={checklistMasterId}
              onChange={(event) => setChecklistMasterId(event.target.value)}
              placeholder="Checklist version id"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Audit title"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={objective}
              onChange={(event) => setObjective(event.target.value)}
              placeholder="Objective"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={scopeSummary}
              onChange={(event) => setScopeSummary(event.target.value)}
              placeholder="Scope summary"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>
          <button
            type="button"
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending || !annualPlanItemId || !title || !objective || !scopeSummary}
            className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
          >
            {createMutation.isPending ? "Creating..." : "Create Internal Audit"}
          </button>
        </section>
      ) : null}

      <DataTable
        title="Execution Tracker"
        rowKey={(row) => row.id}
        data={auditsQuery.data?.data ?? []}
        isLoading={auditsQuery.isLoading}
        error={auditsQuery.error instanceof Error ? auditsQuery.error.message : null}
        emptyMessage="No internal audits are available."
        columns={[
          {
            key: "auditNo",
            header: "Audit No"
          },
          {
            key: "title",
            header: "Audit",
            render: (row) => (
              <Link className="font-medium text-blue-700 hover:text-blue-800" to={`/internal-audits/${row.id}`}>
                {row.title}
              </Link>
            )
          },
          {
            key: "branch",
            header: "Branch",
            render: (row) => row.branch?.branchName ?? "-"
          },
          {
            key: "auditableUnit",
            header: "Auditable Unit",
            render: (row) => row.auditableUnit?.name ?? "-"
          },
          {
            key: "status",
            header: "Status",
            render: (row) => (
              <StatusBadge
                label={row.status.replace(/_/g, " ")}
                variant={row.status === "CLOSED" ? "success" : row.status === "UNDER_REVIEW" ? "info" : "warning"}
              />
            )
          },
          {
            key: "counts",
            header: "Execution Snapshot",
            render: (row) =>
              `${row._count?.checklistResponses ?? 0} responses | ${row._count?.issues ?? 0} issues | ${row._count?.workingPapers ?? 0} papers`
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <div className="flex gap-3">
                <Link className="text-blue-700 hover:text-blue-800" to={`/internal-audits/${row.id}`}>
                  Detail
                </Link>
                <Link className="text-slate-700 hover:text-slate-950" to={`/internal-audits/${row.id}/checklist-responses`}>
                  Checklist
                </Link>
              </div>
            )
          }
        ]}
      />
    </div>
  );
}
