import { DashboardView } from "@/components/dashboards/DashboardView";

export function BranchRiskDashboardPage() {
  return (
    <DashboardView
      dashboardKey="branch-risk"
      eyebrow="Branch Risk Dashboard"
      title="Branch Risk And Coverage View"
      description="Analyze weighted risk score, frequency recommendations, critical observations, and heatmap-ready branch concentration."
    />
  );
}
