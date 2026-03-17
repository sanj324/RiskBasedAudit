import { StatusBadge } from "@/components/common/StatusBadge";
import { formatDate } from "@/lib/utils";
import type { InternalAuditRecord } from "@/lib/internal-audits/api";

const lifecycleEvents = [
  { key: "createdAt", label: "Drafted" },
  { key: "assignedAt", label: "Assigned" },
  { key: "startedAt", label: "Fieldwork Started" },
  { key: "reviewSubmittedAt", label: "Under Review" },
  { key: "finalizedAt", label: "Finalized" },
  { key: "issuedAt", label: "Issued" },
  { key: "closedAt", label: "Closed" },
  { key: "reopenedAt", label: "Reopened" }
] as const;

export function LifecycleTimeline({ audit }: { audit: InternalAuditRecord }) {
  const getEventDate = (key: (typeof lifecycleEvents)[number]["key"]) => {
    const valueMap: Record<(typeof lifecycleEvents)[number]["key"], string | null | undefined> = {
      createdAt: audit.createdAt,
      assignedAt: audit.assignedAt,
      startedAt: audit.startedAt,
      reviewSubmittedAt: audit.reviewSubmittedAt,
      finalizedAt: audit.finalizedAt,
      issuedAt: audit.issuedAt,
      closedAt: audit.closedAt,
      reopenedAt: audit.reopenedAt
    };

    return valueMap[key];
  };

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Lifecycle Timeline</h2>
          <p className="mt-1 text-sm text-slate-500">Track execution, review, issue, and closure progression.</p>
        </div>
        <StatusBadge
          label={audit.status.replace(/_/g, " ")}
          variant={
            audit.status === "CLOSED"
              ? "success"
              : audit.status === "MANAGEMENT_RESPONSE_PENDING" || audit.status === "CLARIFICATION_REQUIRED"
                ? "warning"
                : audit.status === "CAPA_OPEN" || audit.status === "REOPENED"
                  ? "info"
                  : "default"
          }
        />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {lifecycleEvents.map((event) => (
          <div key={event.key} className="rounded-2xl border border-border bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{event.label}</p>
            <p className="mt-2 text-sm font-medium text-slate-900">{formatDate(getEventDate(event.key))}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
