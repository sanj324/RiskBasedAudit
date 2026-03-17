import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { getChecklists } from "@/lib/checklists/api";
import { useAuthStore } from "@/store/authStore";

export function ChecklistListPage() {
  const canCreate = useAuthStore((state) => state.hasPermission("audit.plan.create"));

  const checklistQuery = useQuery({
    queryKey: ["checklists"],
    queryFn: () => getChecklists({ page: 1, pageSize: 20 })
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Checklist Master"
        title="Checklist Library"
        description="Manage checklist masters, approval state, effective dates, version lineage, and weighted item models across all audit types."
        actions={
          canCreate ? (
            <Link
              className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
              to="/checklists/new"
            >
              Create Checklist
            </Link>
          ) : null
        }
      />

      <DataTable
        title="Checklist Register"
        rowKey={(row) => row.id}
        data={checklistQuery.data?.data ?? []}
        isLoading={checklistQuery.isLoading}
        error={checklistQuery.error instanceof Error ? checklistQuery.error.message : null}
        emptyMessage="No checklist versions are available."
        columns={[
          { key: "checklistCode", header: "Code" },
          {
            key: "title",
            header: "Checklist",
            render: (row) => (
              <Link className="font-medium text-blue-700 hover:text-blue-800" to={`/checklists/${row.id}/builder`}>
                {row.title}
              </Link>
            )
          },
          { key: "checklistType", header: "Type", render: (row) => row.checklistType.replace(/_/g, " ") },
          { key: "version", header: "Version" },
          {
            key: "status",
            header: "Status",
            render: (row) => (
              <StatusBadge
                label={row.status.replace(/_/g, " ")}
                variant={row.status === "PUBLISHED" ? "success" : row.status === "PENDING_PUBLISH" ? "warning" : "default"}
              />
            )
          },
          { key: "totalWeight", header: "Weight" },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <div className="flex gap-3">
                <Link className="text-blue-700 hover:text-blue-800" to={`/checklists/${row.id}/builder`}>
                  Builder
                </Link>
                <Link className="text-slate-700 hover:text-slate-950" to={`/checklists/${row.checklistCode}/versions`}>
                  Versions
                </Link>
              </div>
            )
          }
        ]}
      />
    </div>
  );
}
