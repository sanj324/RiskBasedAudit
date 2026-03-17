import { DashboardView } from "@/components/dashboards/DashboardView";

export function CyberVaptDashboardPage() {
  return (
    <DashboardView
      dashboardKey="cyber-vapt"
      eyebrow="Cyber / VAPT Dashboard"
      title="Cyber Risk And Vulnerability MIS"
      description="Track open critical vulnerabilities, overdue remediation, retest backlog, branch exposure, and vulnerability ageing."
    />
  );
}
