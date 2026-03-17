import { DashboardView } from "@/components/dashboards/DashboardView";

export function ComplianceDashboardPage() {
  return (
    <DashboardView
      dashboardKey="compliance"
      eyebrow="Compliance Dashboard"
      title="Regulatory And Policy Compliance MIS"
      description="Track repository publication, clause mappings, compliance-linked observations, overdue compliance actions, and applicability coverage."
    />
  );
}
