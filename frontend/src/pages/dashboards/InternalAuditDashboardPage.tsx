import { DashboardView } from "@/components/dashboards/DashboardView";

export function InternalAuditDashboardPage() {
  return (
    <DashboardView
      dashboardKey="internal-audit"
      eyebrow="Internal Audit Dashboard"
      title="Internal Audit Execution MIS"
      description="Track lifecycle movement, checklist completion, para backlog, severity distribution, branch drill-down, and reviewer productivity."
    />
  );
}
