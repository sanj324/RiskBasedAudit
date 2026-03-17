import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  approveApprovalRequest,
  escalateApprovalRequest,
  getApprovalRequestDetail,
  rejectApprovalRequest
} from "@/lib/approvals/api";
import { formatDate } from "@/lib/utils";

export function ApprovalDetailPage({ requestId }: { requestId: string }) {
  const queryClient = useQueryClient();
  const detailQuery = useQuery({
    queryKey: ["approval-request", requestId],
    queryFn: () => getApprovalRequestDetail(requestId)
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["approval-request", requestId] });
    await queryClient.invalidateQueries({ queryKey: ["approval-requests"] });
  };

  const approveMutation = useMutation({
    mutationFn: () => approveApprovalRequest(requestId, window.prompt("Approval remarks") || "Approved"),
    onSuccess: refresh
  });
  const rejectMutation = useMutation({
    mutationFn: () => rejectApprovalRequest(requestId, window.prompt("Rejection remarks") || "Rejected"),
    onSuccess: refresh
  });
  const escalateMutation = useMutation({
    mutationFn: () =>
      escalateApprovalRequest(requestId, {
        remarks: window.prompt("Escalation remarks") || "Escalated"
      }),
    onSuccess: refresh
  });

  const request = detailQuery.data?.data;

  if (!request) {
    return <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">{detailQuery.isLoading ? "Loading approval request..." : "Approval request not found."}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Approval Detail"
        title={`${request.requestCode} | ${request.actionLabel}`}
        description={`${request.module} | ${request.targetEntityType} | Submitted ${formatDate(request.submittedAt)}`}
        actions={
          <>
            <StatusBadge label={request.status} variant={request.status === "APPROVED" ? "success" : request.status === "REJECTED" ? "danger" : "warning"} />
            <button type="button" onClick={() => approveMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-emerald-200 px-5 font-medium text-emerald-700">
              Approve
            </button>
            <button type="button" onClick={() => rejectMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-rose-200 px-5 font-medium text-rose-700">
              Reject
            </button>
            <button type="button" onClick={() => escalateMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-amber-200 px-5 font-medium text-amber-700">
              Escalate
            </button>
          </>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Maker" value={request.maker?.fullName ?? "-"} />
        <MetricCard label="Current Approver" value={request.currentApprover?.fullName ?? "-"} />
        <MetricCard label="Ageing" value={`${request.ageingHours} hrs`} />
        <MetricCard label="Escalation Level" value={String(request.escalationLevel)} />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <SnapshotCard title="Before Snapshot" value={request.beforeSnapshot} />
        <SnapshotCard title="After Snapshot" value={request.afterSnapshot} />
      </section>

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-slate-950">Decision History</h2>
        <div className="mt-6 space-y-4">
          {request.history.map((item) => (
            <div key={item.id} className="rounded-2xl border border-border bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <StatusBadge label={item.decisionType} variant={item.decisionType === "APPROVED" ? "success" : item.decisionType === "REJECTED" ? "danger" : "warning"} />
                <p className="text-sm text-slate-500">{item.actor?.fullName ?? "System"} | {formatDate(item.actedAt)}</p>
              </div>
              <p className="mt-2 text-sm text-slate-700">{item.remarks || "No remarks"}</p>
            </div>
          ))}
        </div>
      </section>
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

function SnapshotCard({ title, value }: { title: string; value: unknown }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      <pre className="mt-4 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
        {JSON.stringify(value ?? {}, null, 2)}
      </pre>
    </section>
  );
}
