import { DashboardView } from "@/components/dashboards/DashboardView";

export function ExecutiveDashboardPage() {
  return (
    <DashboardView
      dashboardKey="executive"
      eyebrow="Executive Dashboard"
      title="Enterprise Audit Oversight"
      description="Monitor audit coverage, overdue actions, repeat findings, branch risk concentration, and enterprise reviewer throughput."
    />
  );
}
