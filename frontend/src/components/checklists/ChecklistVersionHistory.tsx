import { StatusBadge } from "@/components/common/StatusBadge";
import type { ChecklistRecord } from "@/lib/checklists/api";
import { formatDate } from "@/lib/utils";

export function ChecklistVersionHistory({ versions }: { versions: ChecklistRecord[] }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Version History</h2>
      <div className="mt-4 space-y-3">
        {versions.length === 0 ? (
          <p className="text-sm text-slate-500">No checklist versions found.</p>
        ) : (
          versions.map((version) => (
            <div key={version.id} className="rounded-2xl border border-border bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {version.checklistCode} v{version.version}
                  </p>
                  <p className="text-xs text-slate-500">
                    Effective {formatDate(version.effectiveFrom)} | Published {formatDate(version.publishedAt)}
                  </p>
                </div>
                <ApprovalState status={version.status} />
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function ApprovalState({ status }: { status: string }) {
  const variant =
    status === "PUBLISHED"
      ? "success"
      : status === "PENDING_PUBLISH"
        ? "warning"
        : status === "SUPERSEDED"
          ? "info"
          : "default";

  return <StatusBadge label={status.replace(/_/g, " ")} variant={variant} />;
}
