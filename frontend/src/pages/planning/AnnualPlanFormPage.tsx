import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { AnnualPlanForm, type AnnualPlanFormValues } from "@/components/planning/AnnualPlanForm";
import { ApprovalStatusIndicator } from "@/components/planning/ApprovalStatusIndicator";
import { PageHeader } from "@/components/common/PageHeader";
import {
  approveAnnualPlan,
  createAnnualPlan,
  generateAnnualPlan,
  getAnnualPlan,
  rejectAnnualPlan,
  updateAnnualPlan
} from "@/lib/planning/api";
import { useAuthStore } from "@/store/authStore";

type AnnualPlanFormPageProps = {
  planId?: string;
};

export function AnnualPlanFormPage({ planId }: AnnualPlanFormPageProps) {
  const queryClient = useQueryClient();
  const canApprove = useAuthStore((state) => state.hasPermission(["audit.plan.approve", "approval.approve"]));

  const planQuery = useQuery({
    queryKey: ["annual-plan", planId],
    queryFn: () => getAnnualPlan(planId!),
    enabled: Boolean(planId)
  });

  const createMutation = useMutation({
    mutationFn: createAnnualPlan,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["annual-plans"] });
    }
  });

  const generateMutation = useMutation({
    mutationFn: generateAnnualPlan,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["annual-plans"] });
      await queryClient.invalidateQueries({ queryKey: ["planning-dashboard"] });
    }
  });

  const updateMutation = useMutation({
    mutationFn: (values: AnnualPlanFormValues) => updateAnnualPlan(planId!, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["annual-plan", planId] });
      await queryClient.invalidateQueries({ queryKey: ["annual-plans"] });
    }
  });

  const approveMutation = useMutation({
    mutationFn: () => approveAnnualPlan(planId!, "Plan approved through planning workspace"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["annual-plan", planId] });
      await queryClient.invalidateQueries({ queryKey: ["annual-plans"] });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: () => rejectAnnualPlan(planId!, "Plan requires workload or risk-priority realignment"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["annual-plan", planId] });
      await queryClient.invalidateQueries({ queryKey: ["annual-plans"] });
    }
  });

  const plan = planQuery.data?.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Annual Planning"
        title={planId ? "Edit Annual Audit Plan" : "Create Annual Audit Plan"}
        description="Build audit schedules with manpower planning, reviewer assignments, thematic coverage, surprise audits, and schedule-calendar alignment."
        actions={
          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700"
              to="/planning/annual-plans"
            >
              Back to Plans
            </Link>
            {plan ? <ApprovalStatusIndicator status={plan.status} /> : null}
            {plan && canApprove && plan.status === "PENDING_APPROVAL" ? (
              <>
                <button
                  type="button"
                  onClick={() => approveMutation.mutate()}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 font-medium text-white"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => rejectMutation.mutate()}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-rose-600 px-5 font-medium text-white"
                >
                  Reject
                </button>
              </>
            ) : null}
          </div>
        }
      />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <div className="mb-5 flex justify-end">
          {!planId ? (
            <button
              type="button"
              onClick={() =>
                generateMutation.mutate({
                  code: `AUTO-PLAN-${new Date().getUTCFullYear()}`,
                  planYear: new Date().getUTCFullYear(),
                  title: "System Generated Annual Audit Plan",
                  includeSurpriseAudits: true,
                  includeThematicAudits: true,
                  minimumRiskScore: 40
                })
              }
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-slate-700"
            >
              {generateMutation.isPending ? "Generating..." : "Generate From Risk Model"}
            </button>
          ) : null}
        </div>

        <AnnualPlanForm
          defaultValues={
            plan
              ? {
                  code: plan.code,
                  planYear: plan.planYear,
                  title: plan.title,
                  reviewedByUserId: "",
                  scheduleStartDate: "",
                  scheduleEndDate: "",
                  items: plan.items.map((item) => ({
                    auditableUnitId: item.auditableUnit.id,
                    branchId: item.branch?.id,
                    reviewerUserId: item.reviewer?.id,
                    auditNature: item.auditNature as "REGULAR" | "THEMATIC" | "SURPRISE",
                    frequencyModel: item.auditableUnit.frequencyModel as "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "ANNUAL" | "BIENNIAL" | "EVENT_DRIVEN",
                    calculatedRiskScore: item.calculatedRiskScore,
                    manpowerDays: item.manpowerDays,
                    scheduledMonth: item.scheduledMonth ?? undefined,
                    scheduledQuarter: (item.scheduledQuarter as "Q1" | "Q2" | "Q3" | "Q4" | undefined) ?? undefined,
                    rationale: item.rationale ?? undefined,
                    plannedStartDate: undefined,
                    plannedEndDate: undefined
                  }))
                }
              : undefined
          }
          submitLabel={
            planId
              ? updateMutation.isPending
                ? "Updating..."
                : "Update Plan"
              : createMutation.isPending
                ? "Creating..."
                : "Create Plan"
          }
          isSubmitting={createMutation.isPending || updateMutation.isPending}
          onSubmit={async (values) => {
            if (planId) {
              await updateMutation.mutateAsync(values);
              return;
            }
            await createMutation.mutateAsync(values);
          }}
        />
      </section>
    </div>
  );
}
