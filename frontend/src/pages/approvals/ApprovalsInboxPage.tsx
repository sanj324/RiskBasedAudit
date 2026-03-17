import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { getApprovalRequests } from "@/lib/approvals/api";

export function ApprovalsInboxPage() {
  const [pendingForMe, setPendingForMe] = useState(true);
  const [status, setStatus] = useState("");

  const approvalsQuery = useQuery({
    queryKey: ["approval-requests", pendingForMe, status],
    queryFn: () =>
      getApprovalRequests({
        page: 1,
        pageSize: 50,
        pendingForMe,
        status: status || undefined
      })
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Maker-Checker"
        title="Approval Inbox"
        description="Review pending approvals across users, roles, branch changes, checklists, repository documents, plans, reports, CAPA closure, and sensitive settings."
      />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="flex items-center gap-3 rounded-xl border border-border px-4 text-sm text-slate-700">
            <input type="checkbox" checked={pendingForMe} onChange={(event) => setPendingForMe(event.target.checked)} />
            Pending for me
          </label>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
            <option value="">All statuses</option>
            {["PENDING", "APPROVED", "REJECTED", "ESCALATED", "CANCELLED"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </section>

      <DataTable
        title="Approval Queue"
        rowKey={(row) => row.id}
        data={approvalsQuery.data?.data ?? []}
        isLoading={approvalsQuery.isLoading}
        error={approvalsQuery.error instanceof Error ? approvalsQuery.error.message : null}
        emptyMessage="No approval requests available."
        columns={[
          { key: "requestCode", header: "Request Code" },
          { key: "module", header: "Module" },
          { key: "actionLabel", header: "Action" },
          { key: "maker", header: "Maker", render: (row) => row.maker?.fullName ?? "-" },
          {
            key: "ageing",
            header: "Ageing",
            render: (row) => (
              <span className={row.slaBreached ? "font-semibold text-rose-700" : "text-slate-700"}>
                {row.ageingHours} hrs
              </span>
            )
          },
          {
            key: "status",
            header: "Status",
            render: (row) => (
              <StatusBadge
                label={row.status}
                variant={row.status === "APPROVED" ? "success" : row.status === "REJECTED" ? "danger" : row.status === "ESCALATED" ? "warning" : "info"}
              />
            )
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <Link className="text-blue-700 hover:text-blue-800" to={`/approvals/${row.id}`}>
                Open
              </Link>
            )
          }
        ]}
      />
    </div>
  );
}
