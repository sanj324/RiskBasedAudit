import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { AuditDefinitionSection } from "@/components/internal-audits/AuditDefinitionSection";
import { IssueDraftSection } from "@/components/internal-audits/IssueDraftSection";
import { LifecycleTimeline } from "@/components/internal-audits/LifecycleTimeline";
import { ReviewerNoteSection } from "@/components/internal-audits/ReviewerNoteSection";
import { SampleTestingSection } from "@/components/internal-audits/SampleTestingSection";
import { WorkingPaperSection } from "@/components/internal-audits/WorkingPaperSection";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  closeInternalAudit,
  finalizeInternalAudit,
  getInternalAuditDetail,
  issueInternalAudit,
  reopenInternalAudit,
  startInternalAudit,
  submitInternalAuditForReview
} from "@/lib/internal-audits/api";
import { formatDate } from "@/lib/utils";

type InternalAuditDetailPageProps = {
  auditId: string;
};

export function InternalAuditDetailPage({ auditId }: InternalAuditDetailPageProps) {
  const queryClient = useQueryClient();
  const auditQuery = useQuery({
    queryKey: ["internal-audit", auditId],
    queryFn: () => getInternalAuditDetail(auditId)
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["internal-audit", auditId] });
    await queryClient.invalidateQueries({ queryKey: ["internal-audits"] });
  };

  const startMutation = useMutation({
    mutationFn: () => startInternalAudit(auditId),
    onSuccess: refresh
  });
  const submitMutation = useMutation({
    mutationFn: () => submitInternalAuditForReview(auditId),
    onSuccess: refresh
  });
  const finalizeMutation = useMutation({
    mutationFn: () => finalizeInternalAudit(auditId),
    onSuccess: refresh
  });
  const issueMutation = useMutation({
    mutationFn: () => issueInternalAudit(auditId),
    onSuccess: refresh
  });
  const closeMutation = useMutation({
    mutationFn: () => closeInternalAudit(auditId),
    onSuccess: refresh
  });
  const reopenMutation = useMutation({
    mutationFn: () => reopenInternalAudit(auditId),
    onSuccess: refresh
  });

  const audit = auditQuery.data?.data;

  if (!audit) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        {auditQuery.isLoading ? "Loading audit..." : "Audit not found."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Internal Audit"
        title={`${audit.auditNo} | ${audit.title}`}
        description={`${audit.branch?.branchName ?? "Branch"} | ${audit.auditableUnit?.name ?? "Auditable Unit"} | Updated ${formatDate(audit.updatedAt)}`}
        actions={
          <>
            <StatusBadge label={audit.status.replace(/_/g, " ")} variant={audit.status === "CLOSED" ? "success" : "warning"} />
            <Link
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700"
              to={`/internal-audits/${auditId}/checklist-responses`}
            >
              Checklist Responses
            </Link>
            <button type="button" onClick={() => startMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium text-slate-700">
              Start
            </button>
            <button type="button" onClick={() => submitMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium text-slate-700">
              Submit Review
            </button>
            <button type="button" onClick={() => finalizeMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium text-slate-700">
              Finalize
            </button>
            <button type="button" onClick={() => issueMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium text-slate-700">
              Issue
            </button>
            <button type="button" onClick={() => closeMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-emerald-200 px-5 text-sm font-medium text-emerald-700">
              Close
            </button>
            <button type="button" onClick={() => reopenMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-amber-200 px-5 text-sm font-medium text-amber-700">
              Reopen
            </button>
          </>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Assignments" value={String(audit.assignments.length)} />
        <MetricCard label="Checklist Responses" value={String(audit.checklistResponses.length)} />
        <MetricCard label="Issues Drafted" value={String(audit.issues.length)} />
        <MetricCard label="Reviewer Notes" value={String(audit.reviewerNotes.length)} />
      </section>

      <AuditDefinitionSection audit={audit} />
      <LifecycleTimeline audit={audit} />
      <WorkingPaperSection audit={audit} />
      <SampleTestingSection audit={audit} />
      <IssueDraftSection audit={audit} />
      <ReviewerNoteSection audit={audit} />
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}
