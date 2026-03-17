import { DashboardView } from "@/components/dashboards/DashboardView";

export function AuditCommitteeDashboardPage() {
  return (
    <DashboardView
      dashboardKey="audit-committee"
      eyebrow="Audit Committee Dashboard"
      title="Committee Pack Dashboard"
      description="Provide committee-ready visibility into audit coverage, high-risk branches, open critical vulnerabilities, escalated approvals, and enterprise action backlog."
    />
  );
}
