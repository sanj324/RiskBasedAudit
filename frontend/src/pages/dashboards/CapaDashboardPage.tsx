import { DashboardView } from "@/components/dashboards/DashboardView";

export function CapaDashboardPage() {
  return (
    <DashboardView
      dashboardKey="capa"
      eyebrow="CAPA Dashboard"
      title="Corrective Action Oversight"
      description="Track ageing, overdue CAPA, owner-wise pendency, branch pendency, repeat non-compliance, and high-risk remediation backlog."
    />
  );
}
