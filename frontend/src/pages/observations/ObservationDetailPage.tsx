import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ObservationForm } from "@/components/observations/ObservationForm";
import { ObservationResponseSection } from "@/components/observations/ObservationResponseSection";
import { ObservationTimeline } from "@/components/observations/ObservationTimeline";
import {
  acceptObservation,
  approveObservation,
  closeObservation,
  getObservationDetail,
  issueObservation,
  reopenObservation,
  reviewObservation,
  startObservationCapa,
  submitObservationClosure,
  updateObservation,
  verifyObservation
} from "@/lib/observations/api";
import { formatDate } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

type ObservationDetailPageProps = {
  observationId: string;
};

export function ObservationDetailPage({ observationId }: ObservationDetailPageProps) {
  const queryClient = useQueryClient();
  const canEdit = useAuthStore((state) => state.hasPermission("observation.edit"));

  const observationQuery = useQuery({
    queryKey: ["observation", observationId],
    queryFn: () => getObservationDetail(observationId)
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["observation", observationId] });
    await queryClient.invalidateQueries({ queryKey: ["observations"] });
  };

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => updateObservation(observationId, payload),
    onSuccess: refresh
  });

  const reviewMutation = useLifecycleMutation(() => reviewObservation(observationId, prompt("Review remarks") || undefined), refresh);
  const approveMutation = useLifecycleMutation(() => approveObservation(observationId, prompt("Approval remarks") || undefined), refresh);
  const issueMutation = useLifecycleMutation(() => issueObservation(observationId, prompt("Issue remarks") || undefined), refresh);
  const acceptMutation = useLifecycleMutation(() => acceptObservation(observationId, prompt("Acceptance remarks") || undefined), refresh);
  const capaMutation = useLifecycleMutation(() => startObservationCapa(observationId, prompt("CAPA remarks") || undefined), refresh);
  const closureMutation = useLifecycleMutation(() => submitObservationClosure(observationId, prompt("Closure submission remarks") || undefined), refresh);
  const verifyMutation = useLifecycleMutation(() => verifyObservation(observationId, prompt("Verification notes") || undefined), refresh);
  const closeMutation = useLifecycleMutation(() => closeObservation(observationId, prompt("Closure remarks") || undefined), refresh);
  const reopenMutation = useLifecycleMutation(() => reopenObservation(observationId, prompt("Reopen remarks") || undefined), refresh);

  const observation = observationQuery.data?.data;

  if (!observation) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        {observationQuery.isLoading ? "Loading observation..." : "Observation not found."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Observation Detail"
        title={`${observation.observationNo} | ${observation.title}`}
        description={`${observation.linkedBranch?.branchName ?? "Branch"} | Due ${formatDate(observation.dueDate)} | Updated ${formatDate(observation.updatedAt)}`}
        actions={
          <>
            <StatusBadge label={observation.status.replace(/_/g, " ")} variant={observation.status === "CLOSED" ? "success" : "warning"} />
            <ActionButton label="Review" onClick={() => reviewMutation.mutate()} />
            <ActionButton label="Approve" onClick={() => approveMutation.mutate()} />
            <ActionButton label="Issue" onClick={() => issueMutation.mutate()} />
            <ActionButton label="Accept" onClick={() => acceptMutation.mutate()} />
            <ActionButton label="Start CAPA" onClick={() => capaMutation.mutate()} />
            <ActionButton label="Submit Closure" onClick={() => closureMutation.mutate()} />
            <ActionButton label="Verify" onClick={() => verifyMutation.mutate()} />
            <ActionButton label="Close" onClick={() => closeMutation.mutate()} />
            <ActionButton label="Reopen" onClick={() => reopenMutation.mutate()} />
          </>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Severity" value={observation.severity} />
        <MetricCard label="Residual Risk" value={observation.residualRisk ?? "Not set"} />
        <MetricCard label="Department" value={observation.department} />
        <MetricCard label="Lifecycle Events" value={String(observation.lifecycleEvents.length)} />
      </section>

      {canEdit ? (
        <ObservationForm
          initialValue={{
            title: observation.title,
            description: observation.description,
            observation: observation.observation,
            criteria: observation.criteria,
            condition: observation.condition,
            cause: observation.cause ?? "",
            effectRiskImplication: observation.effectRiskImplication,
            recommendation: observation.recommendation,
            severity: observation.severity,
            department: observation.department,
            ownerUserId: observation.ownerUserId ?? "",
            dueDate: observation.dueDate.slice(0, 10),
            linkedBranchId: observation.linkedBranchId,
            internalAuditExecutionId: observation.internalAuditExecutionId ?? "",
            edpAuditExecutionId: observation.edpAuditExecutionId ?? "",
            linkedChecklistItemId: observation.linkedChecklistItemId ?? "",
            linkedRegulatoryReferences: observation.linkedRegulatoryReferences.join(", "),
            linkedPolicyReferences: observation.linkedPolicyReferences.join(", "),
            linkedEvidenceReferences: observation.linkedEvidenceReferences.join(", "),
            repeatFindingFlag: observation.repeatFindingFlag,
            residualRisk: observation.residualRisk ?? "MEDIUM"
          }}
          submitLabel="Update Observation"
          isSubmitting={updateMutation.isPending}
          onSubmit={(payload) => updateMutation.mutate(payload)}
        />
      ) : null}

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-slate-950">Linked References</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <p><span className="font-semibold">Branch:</span> {observation.linkedBranch?.branchName ?? "-"}</p>
            <p><span className="font-semibold">Internal Audit:</span> {observation.internalAuditExecution?.auditNo ?? "-"}</p>
            <p><span className="font-semibold">EDP Audit:</span> {observation.edpAuditExecution?.auditNo ?? "-"}</p>
            <p><span className="font-semibold">Checklist Item:</span> {observation.linkedChecklistItem?.itemCode ?? "-"}</p>
            <p><span className="font-semibold">Regulatory References:</span> {observation.linkedRegulatoryReferences.join(", ") || "-"}</p>
            <p><span className="font-semibold">Policy References:</span> {observation.linkedPolicyReferences.join(", ") || "-"}</p>
            <p><span className="font-semibold">Evidence References:</span> {observation.linkedEvidenceReferences.join(", ") || "-"}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-slate-950">Finding Narrative</h2>
          <div className="mt-4 space-y-4 text-sm text-slate-700">
            <NarrativeRow label="Observation" value={observation.observation} />
            <NarrativeRow label="Criteria" value={observation.criteria} />
            <NarrativeRow label="Condition" value={observation.condition} />
            <NarrativeRow label="Cause" value={observation.cause ?? "-"} />
            <NarrativeRow label="Effect / Risk Implication" value={observation.effectRiskImplication} />
            <NarrativeRow label="Recommendation" value={observation.recommendation} />
          </div>
        </div>
      </section>

      <ObservationResponseSection observation={observation} />
      <ObservationTimeline observation={observation} />
    </div>
  );
}

function useLifecycleMutation(mutationFn: () => Promise<unknown>, onSuccess: () => Promise<void>) {
  return useMutation({
    mutationFn,
    onSuccess
  });
}

function ActionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-slate-700"
    >
      {label}
    </button>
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

function NarrativeRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-semibold text-slate-900">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-slate-700">{value}</p>
    </div>
  );
}
