import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { PlanningDashboardWidgets } from "@/components/planning/PlanningDashboardWidgets";
import { ApprovalStatusIndicator } from "@/components/planning/ApprovalStatusIndicator";
import { getAnnualPlans, getPlanningDashboard, submitAnnualPlan } from "@/lib/planning/api";
import { formatDate } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

export function AnnualPlanListPage() {
  const queryClient = useQueryClient();
  const canCreate = useAuthStore((state) => state.hasPermission("audit.plan.create"));

  const plansQuery = useQuery({
    queryKey: ["annual-plans"],
    queryFn: () => getAnnualPlans({ page: 1, pageSize: 20 })
  });

  const dashboardQuery = useQuery({
    queryKey: ["planning-dashboard"],
    queryFn: () => getPlanningDashboard()
  });

  const submitMutation = useMutation({
    mutationFn: submitAnnualPlan,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["annual-plans"] });
      await queryClient.invalidateQueries({ queryKey: ["planning-dashboard"] });
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Annual Planning"
        title="Annual Audit Plans"
        description="Create and manage annual audit plans with manpower allocation, thematic coverage, surprise audit selection, and formal approval workflow."
        actions={
          canCreate ? (
            <Link
              className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
              to="/planning/annual-plans/new"
            >
              Create Plan
            </Link>
          ) : null
        }
      />

      <PlanningDashboardWidgets data={dashboardQuery.data?.data.summary} />

      <DataTable
        title="Plan Register"
        rowKey={(row) => row.id}
        data={plansQuery.data?.data ?? []}
        isLoading={plansQuery.isLoading}
        error={plansQuery.error instanceof Error ? plansQuery.error.message : null}
        columns={[
          { key: "code", header: "Code" },
          {
            key: "title",
            header: "Plan",
            render: (row) => (
              <Link className="font-medium text-blue-700 hover:text-blue-800" to={`/planning/annual-plans/${row.id}/edit`}>
                {row.title}
              </Link>
            )
          },
          { key: "planYear", header: "Year" },
          { key: "totalUnits", header: "Units" },
          { key: "totalManpowerDays", header: "Manpower Days" },
          { key: "status", header: "Status", render: (row) => <ApprovalStatusIndicator status={row.status} /> },
          {
            key: "submittedAt",
            header: "Submitted",
            render: (row) => formatDate(row.submittedAt)
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <div className="flex gap-3">
                <Link className="text-blue-700 hover:text-blue-800" to={`/planning/annual-plans/${row.id}/edit`}>
                  Open
                </Link>
                {row.status === "DRAFT" ? (
                  <button
                    type="button"
                    onClick={() => submitMutation.mutate(row.id)}
                    className="text-slate-700 hover:text-slate-950"
                  >
                    Submit
                  </button>
                ) : null}
              </div>
            )
          }
        ]}
      />
    </div>
  );
}
