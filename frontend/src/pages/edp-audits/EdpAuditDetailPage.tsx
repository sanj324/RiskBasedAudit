import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { EdpChecklistScoringView } from "@/components/edp-audits/EdpChecklistScoringView";
import { EdpEvidencePanel } from "@/components/edp-audits/EdpEvidencePanel";
import { EdpFindingsRegister } from "@/components/edp-audits/EdpFindingsRegister";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  closeEdpAudit,
  finalizeEdpAudit,
  getEdpAuditDetail,
  issueEdpAudit,
  reopenEdpAudit,
  startEdpAudit,
  submitEdpAuditForReview
} from "@/lib/edp-audits/api";

type EdpAuditDetailPageProps = {
  auditId: string;
};

export function EdpAuditDetailPage({ auditId }: EdpAuditDetailPageProps) {
  const queryClient = useQueryClient();
  const auditQuery = useQuery({
    queryKey: ["edp-audit", auditId],
    queryFn: () => getEdpAuditDetail(auditId)
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["edp-audit", auditId] });
    await queryClient.invalidateQueries({ queryKey: ["edp-audits"] });
  };

  const startMutation = useMutation({ mutationFn: () => startEdpAudit(auditId), onSuccess: refresh });
  const submitMutation = useMutation({ mutationFn: () => submitEdpAuditForReview(auditId), onSuccess: refresh });
  const finalizeMutation = useMutation({ mutationFn: () => finalizeEdpAudit(auditId), onSuccess: refresh });
  const issueMutation = useMutation({ mutationFn: () => issueEdpAudit(auditId), onSuccess: refresh });
  const closeMutation = useMutation({ mutationFn: () => closeEdpAudit(auditId), onSuccess: refresh });
  const reopenMutation = useMutation({ mutationFn: () => reopenEdpAudit(auditId), onSuccess: refresh });

  const audit = auditQuery.data?.data;

  if (!audit) {
    return <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">{auditQuery.isLoading ? "Loading EDP audit..." : "EDP audit not found."}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="EDP / IS Audit"
        title={`${audit.auditNo} | ${audit.title}`}
        description={`${audit.branch?.branchName ?? "Branch"} | ${audit.auditableUnit?.name ?? "Auditable Unit"} | Technology control score ${audit.scorePercent.toFixed(2)}%`}
        actions={
          <>
            <StatusBadge label={audit.status.replace(/_/g, " ")} variant={audit.status === "CLOSED" ? "success" : "warning"} />
            <Link className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700" to={`/edp-audits/${audit.id}/scoring`}>
              Checklist / Scoring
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

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Control Score" value={`${audit.scorePercent.toFixed(2)}%`} />
        <MetricCard label="Findings" value={String(audit.findings.length)} />
        <MetricCard label="Evidence Items" value={String(audit.evidenceItems.length)} />
      </section>

      <EdpChecklistScoringView audit={audit} />
      <EdpFindingsRegister audit={audit} />
      <EdpEvidencePanel audit={audit} />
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
