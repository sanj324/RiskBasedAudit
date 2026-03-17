import { StatusBadge } from "@/components/common/StatusBadge";
import { formatDate } from "@/lib/utils";
import type { ObservationRecord } from "@/lib/observations/api";

export function ObservationTimeline({ observation }: { observation: ObservationRecord }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Lifecycle Timeline</p>
          <h2 className="mt-2 text-lg font-semibold text-slate-950">Status Movement</h2>
        </div>
        <StatusBadge label={observation.status.replace(/_/g, " ")} variant="info" />
      </div>

      <div className="mt-6 space-y-4">
        {observation.lifecycleEvents.map((event) => (
          <div key={event.id} className="rounded-2xl border border-border bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge label={event.toStatus.replace(/_/g, " ")} variant="warning" />
              <span className="text-sm text-slate-500">
                {event.fromStatus ? `From ${event.fromStatus.replace(/_/g, " ")} to ` : ""}
                {event.toStatus.replace(/_/g, " ")}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-700">{event.remarks || "No remarks provided."}</p>
            <p className="mt-2 text-xs text-slate-500">
              {event.actor?.fullName ?? "System"} | {formatDate(event.createdAt)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
