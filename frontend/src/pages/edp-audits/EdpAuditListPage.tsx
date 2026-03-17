import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { createEdpAudit, getEdpAudits } from "@/lib/edp-audits/api";

export function EdpAuditListPage() {
  const queryClient = useQueryClient();
  const [annualPlanItemId, setAnnualPlanItemId] = useState("");
  const [checklistMasterId, setChecklistMasterId] = useState("");
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [scopeSummary, setScopeSummary] = useState("");

  const auditsQuery = useQuery({
    queryKey: ["edp-audits"],
    queryFn: () => getEdpAudits({ page: 1, pageSize: 20 })
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createEdpAudit({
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
      await queryClient.invalidateQueries({ queryKey: ["edp-audits"] });
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="EDP / IS Audit"
        title="Technology Audit Register"
        description="Run ITGC, access, DR, logging, endpoint, network, database, and API control audits with weighted scoring."
      />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-slate-950">Create EDP / IS Audit</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <input value={annualPlanItemId} onChange={(e) => setAnnualPlanItemId(e.target.value)} placeholder="Approved plan item id" className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" />
          <input value={checklistMasterId} onChange={(e) => setChecklistMasterId(e.target.value)} placeholder="Checklist version id" className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" />
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Audit title" className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" />
          <input value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Objective" className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" />
          <input value={scopeSummary} onChange={(e) => setScopeSummary(e.target.value)} placeholder="Scope summary" className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" />
        </div>
        <button type="button" onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !annualPlanItemId || !title || !objective || !scopeSummary} className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70">
          {createMutation.isPending ? "Creating..." : "Create EDP Audit"}
        </button>
      </section>

      <DataTable
        title="EDP / IS Audit Register"
        rowKey={(row) => row.id}
        data={auditsQuery.data?.data ?? []}
        isLoading={auditsQuery.isLoading}
        error={auditsQuery.error instanceof Error ? auditsQuery.error.message : null}
        emptyMessage="No EDP / IS audits are available."
        columns={[
          { key: "auditNo", header: "Audit No" },
          {
            key: "title",
            header: "Audit",
            render: (row) => <Link className="font-medium text-blue-700 hover:text-blue-800" to={`/edp-audits/${row.id}`}>{row.title}</Link>
          },
          { key: "branch", header: "Branch", render: (row) => row.branch?.branchName ?? "-" },
          {
            key: "status",
            header: "Status",
            render: (row) => <StatusBadge label={row.status.replace(/_/g, " ")} variant={row.status === "CLOSED" ? "success" : "warning"} />
          },
          { key: "scorePercent", header: "Score", render: (row) => `${row.scorePercent.toFixed(2)}%` },
          {
            key: "snapshot",
            header: "Snapshot",
            render: (row) => `${row._count?.checklistResponses ?? 0} responses | ${row._count?.findings ?? 0} findings | ${row._count?.evidenceItems ?? 0} evidence`
          }
        ]}
      />
    </div>
  );
}
