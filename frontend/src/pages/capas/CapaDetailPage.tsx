import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { CapaClosureValidationSection } from "@/components/capas/CapaClosureValidationSection";
import { CapaExtensionSection } from "@/components/capas/CapaExtensionSection";
import { CapaForm } from "@/components/capas/CapaForm";
import { CapaProgressSection } from "@/components/capas/CapaProgressSection";
import { getCapaDetail, reopenCapa, updateCapa } from "@/lib/capas/api";
import { formatDate } from "@/lib/utils";

export function CapaDetailPage({ capaId }: { capaId: string }) {
  const queryClient = useQueryClient();
  const capaQuery = useQuery({
    queryKey: ["capa", capaId],
    queryFn: () => getCapaDetail(capaId)
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["capa", capaId] });
    await queryClient.invalidateQueries({ queryKey: ["capas"] });
    await queryClient.invalidateQueries({ queryKey: ["capa-dashboard"] });
  };

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => updateCapa(capaId, payload),
    onSuccess: refresh
  });
  const reopenMutation = useMutation({
    mutationFn: () => reopenCapa(capaId, window.prompt("Reopen remarks") || undefined),
    onSuccess: refresh
  });

  const capa = capaQuery.data?.data;

  if (!capa) {
    return <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">{capaQuery.isLoading ? "Loading CAPA..." : "CAPA not found."}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CAPA Detail"
        title={`${capa.capaNo} | ${capa.observation.title}`}
        description={`${capa.linkedBranch.branchName} | Target ${formatDate(capa.targetDate)} | Owner ${capa.actionOwner.fullName}`}
        actions={
          <>
            <StatusBadge label={capa.status.replace(/_/g, " ")} variant={capa.status === "CLOSED" ? "success" : "warning"} />
            <button type="button" onClick={() => reopenMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-slate-700">
              Reopen
            </button>
          </>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Severity" value={capa.observation.severity} />
        <MetricCard label="Completion" value={`${capa.completionPercent}%`} />
        <MetricCard label="Ageing" value={`${capa.ageingDays} days`} />
        <MetricCard label="Overdue" value={capa.isOverdue ? "Yes" : "No"} />
        <MetricCard label="Repeat Non-Compliance" value={capa.repeatNonComplianceDetected ? "Detected" : "No"} />
      </section>

      <CapaForm
        initialValue={{
          observationId: capa.observationId,
          actionPlan: capa.actionPlan,
          actionOwnerUserId: capa.actionOwnerUserId,
          targetDate: capa.targetDate.slice(0, 10)
        }}
        submitLabel="Update CAPA"
        isSubmitting={updateMutation.isPending}
        onSubmit={(payload) => updateMutation.mutate(payload)}
      />

      <CapaProgressSection capa={capa} />
      <CapaExtensionSection capa={capa} />
      <CapaClosureValidationSection capa={capa} />
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}
