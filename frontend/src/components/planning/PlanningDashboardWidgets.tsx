import { CalendarClock, ClipboardCheck, ShieldAlert, Users2 } from "lucide-react";

import type { PlanningDashboardData } from "@/lib/planning/api";

const widgets = [
  { key: "totalPlans", label: "Total Plans", icon: ClipboardCheck, tone: "bg-blue-100 text-blue-700" },
  { key: "totalPlannedAudits", label: "Planned Audits", icon: CalendarClock, tone: "bg-indigo-100 text-indigo-700" },
  { key: "overdueAuditPlans", label: "Overdue Planning", icon: ShieldAlert, tone: "bg-rose-100 text-rose-700" },
  { key: "totalManpowerDays", label: "Manpower Days", icon: Users2, tone: "bg-amber-100 text-amber-700" }
] as const;

export function PlanningDashboardWidgets({ data }: { data: PlanningDashboardData["summary"] | undefined }) {
  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {widgets.map((widget) => (
        <article key={widget.key} className="rounded-2xl border border-border bg-white p-5 shadow-soft">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">{widget.label}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">
                {data ? data[widget.key] : "-"}
              </p>
            </div>
            <div className={`rounded-2xl p-3 ${widget.tone}`}>
              <widget.icon className="h-5 w-5" />
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
