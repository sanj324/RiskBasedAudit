import { DashboardView } from "@/components/dashboards/DashboardView";

export function EdpIsDashboardPage() {
  return (
    <DashboardView
      dashboardKey="edp-is"
      eyebrow="EDP / IS Dashboard"
      title="Technology Control Assurance MIS"
      description="Monitor EDP / IS audit execution, score trends, finding severity, branch-wise exposure, and technical reviewer productivity."
    />
  );
}
