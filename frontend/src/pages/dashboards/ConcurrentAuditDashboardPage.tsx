import { DashboardView } from "@/components/dashboards/DashboardView";

export function ConcurrentAuditDashboardPage() {
  return (
    <DashboardView
      dashboardKey="concurrent-audit"
      eyebrow="Concurrent Audit Dashboard"
      title="Concurrent Audit Oversight"
      description="Review concurrent exception pendency, irregularity trends, branch-level outliers, overdue action build-up, and reviewer load."
    />
  );
}
