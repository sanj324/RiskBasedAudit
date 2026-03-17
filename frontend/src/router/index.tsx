import type { ReactNode } from "react";
import { createBrowserRouter, Navigate, Outlet, useParams } from "react-router-dom";

import { AppLayout } from "@/layouts/AppLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { ChecklistBuilderPage } from "@/pages/checklists/ChecklistBuilderPage";
import { ChecklistListPage } from "@/pages/checklists/ChecklistListPage";
import { ChecklistVersionHistoryPage } from "@/pages/checklists/ChecklistVersionHistoryPage";
import { AuthGuard } from "@/store/authStore";
import { PermissionGuard } from "./PermissionGuard";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { AuditLogPage } from "@/pages/audit-logs/AuditLogPage";
import { ApprovalDetailPage } from "@/pages/approvals/ApprovalDetailPage";
import { ApprovalsInboxPage } from "@/pages/approvals/ApprovalsInboxPage";
import { BranchDetailPage } from "@/pages/branches/BranchDetailPage";
import { BranchListPage } from "@/pages/branches/BranchListPage";
import { CapaDetailPage } from "@/pages/capas/CapaDetailPage";
import { CapaListPage } from "@/pages/capas/CapaListPage";
import { VulnerabilityDetailPage } from "@/pages/cyber-vapt/VulnerabilityDetailPage";
import { VulnerabilityListPage } from "@/pages/cyber-vapt/VulnerabilityListPage";
import { DashboardPage } from "@/pages/dashboard/DashboardPage";
import { AuditCommitteeDashboardPage } from "@/pages/dashboards/AuditCommitteeDashboardPage";
import { BranchRiskDashboardPage } from "@/pages/dashboards/BranchRiskDashboardPage";
import { CapaDashboardPage } from "@/pages/dashboards/CapaDashboardPage";
import { ComplianceDashboardPage } from "@/pages/dashboards/ComplianceDashboardPage";
import { ConcurrentAuditDashboardPage } from "@/pages/dashboards/ConcurrentAuditDashboardPage";
import { CyberVaptDashboardPage } from "@/pages/dashboards/CyberVaptDashboardPage";
import { EdpIsDashboardPage } from "@/pages/dashboards/EdpIsDashboardPage";
import { InternalAuditDashboardPage } from "@/pages/dashboards/InternalAuditDashboardPage";
import { EdpAuditDetailPage } from "@/pages/edp-audits/EdpAuditDetailPage";
import { EdpAuditListPage } from "@/pages/edp-audits/EdpAuditListPage";
import { EdpAuditScoringPage } from "@/pages/edp-audits/EdpAuditScoringPage";
import { DocumentsPage } from "@/pages/evidence/DocumentsPage";
import { InternalAuditChecklistResponsePage } from "@/pages/internal-audits/InternalAuditChecklistResponsePage";
import { InternalAuditDetailPage } from "@/pages/internal-audits/InternalAuditDetailPage";
import { InternalAuditListPage } from "@/pages/internal-audits/InternalAuditListPage";
import { ObservationDetailPage } from "@/pages/observations/ObservationDetailPage";
import { ObservationRegisterPage } from "@/pages/observations/ObservationRegisterPage";
import { AnnualPlanFormPage } from "@/pages/planning/AnnualPlanFormPage";
import { AnnualPlanListPage } from "@/pages/planning/AnnualPlanListPage";
import { AuditUniversePage } from "@/pages/planning/AuditUniversePage";
import { RiskScoringPage } from "@/pages/planning/RiskScoringPage";
import { CircularRepositoryPage } from "@/pages/repository/CircularRepositoryPage";
import { PolicyRepositoryPage } from "@/pages/repository/PolicyRepositoryPage";
import { RepositoryFormPage } from "@/pages/repository/RepositoryFormPage";
import { RepositoryMappingPage } from "@/pages/repository/RepositoryMappingPage";
import { RepositoryVersionHistoryPage } from "@/pages/repository/RepositoryVersionHistoryPage";
import { ReportHistoryPage } from "@/pages/reports/ReportHistoryPage";
import { ReportsListPage } from "@/pages/reports/ReportsListPage";
import { NotFoundPage } from "@/pages/system/NotFoundPage";
import { UnauthorizedPage } from "@/pages/system/UnauthorizedPage";

function ProtectedOutlet() {
  return (
    <AuthGuard>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </AuthGuard>
  );
}

function withPermission(
  element: ReactNode,
  permissions: string[],
  match: "all" | "any" = "all"
) {
  return (
    <PermissionGuard permissions={permissions} match={match}>
      {element}
    </PermissionGuard>
  );
}

function BranchDetailRoute() {
  const { branchId = "" } = useParams();
  return <BranchDetailPage branchId={branchId} />;
}

function ApprovalDetailRoute() {
  const { requestId = "" } = useParams();
  return <ApprovalDetailPage requestId={requestId} />;
}

function AnnualPlanEditRoute() {
  const { planId = "" } = useParams();
  return <AnnualPlanFormPage planId={planId} />;
}

function ChecklistBuilderRoute() {
  const { checklistId = "" } = useParams();
  return <ChecklistBuilderPage checklistId={checklistId} />;
}

function ChecklistVersionHistoryRoute() {
  const { checklistCode = "" } = useParams();
  return <ChecklistVersionHistoryPage checklistCode={checklistCode} />;
}

function InternalAuditDetailRoute() {
  const { auditId = "" } = useParams();
  return <InternalAuditDetailPage auditId={auditId} />;
}

function InternalAuditChecklistRoute() {
  const { auditId = "" } = useParams();
  return <InternalAuditChecklistResponsePage auditId={auditId} />;
}

function EdpAuditDetailRoute() {
  const { auditId = "" } = useParams();
  return <EdpAuditDetailPage auditId={auditId} />;
}

function EdpAuditScoringRoute() {
  const { auditId = "" } = useParams();
  return <EdpAuditScoringPage auditId={auditId} />;
}

function VulnerabilityDetailRoute() {
  const { vulnerabilityId = "" } = useParams();
  return <VulnerabilityDetailPage vulnerabilityId={vulnerabilityId} />;
}

function ObservationDetailRoute() {
  const { observationId = "" } = useParams();
  return <ObservationDetailPage observationId={observationId} />;
}

function RepositoryFormRoute() {
  const { documentId = "" } = useParams();
  return <RepositoryFormPage documentId={documentId} />;
}

function RepositoryHistoryRoute() {
  const { documentCode = "" } = useParams();
  return <RepositoryVersionHistoryPage documentCode={documentCode} />;
}

function CapaDetailRoute() {
  const { capaId = "" } = useParams();
  return <CapaDetailPage capaId={capaId} />;
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/dashboard" replace />
  },
  {
    element: <AuthLayout />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> }
    ]
  },
  {
    element: <ProtectedOutlet />,
    children: [
      { path: "/dashboard", element: withPermission(<DashboardPage />, ["mis.view"]) },
      { path: "/dashboards/executive", element: withPermission(<DashboardPage />, ["mis.view"]) },
      { path: "/dashboards/internal-audit", element: withPermission(<InternalAuditDashboardPage />, ["mis.view"]) },
      { path: "/dashboards/concurrent-audit", element: withPermission(<ConcurrentAuditDashboardPage />, ["mis.view"]) },
      { path: "/dashboards/edp-is", element: withPermission(<EdpIsDashboardPage />, ["mis.view"]) },
      { path: "/dashboards/cyber-vapt", element: withPermission(<CyberVaptDashboardPage />, ["mis.view"]) },
      { path: "/dashboards/capa", element: withPermission(<CapaDashboardPage />, ["mis.view"]) },
      { path: "/dashboards/branch-risk", element: withPermission(<BranchRiskDashboardPage />, ["mis.view"]) },
      { path: "/dashboards/compliance", element: withPermission(<ComplianceDashboardPage />, ["mis.view"]) },
      { path: "/dashboards/audit-committee", element: withPermission(<AuditCommitteeDashboardPage />, ["mis.view"]) },
      { path: "/cyber-vapt/dashboard", element: withPermission(<CyberVaptDashboardPage />, ["mis.view"]) },
      { path: "/cyber-vapt/vulnerabilities", element: withPermission(<VulnerabilityListPage />, ["audit.engagement.view"]) },
      { path: "/cyber-vapt/vulnerabilities/:vulnerabilityId", element: withPermission(<VulnerabilityDetailRoute />, ["audit.engagement.view"]) },
      { path: "/approvals", element: withPermission(<ApprovalsInboxPage />, ["approval.view", "approval.approve"], "any") },
      { path: "/approvals/:requestId", element: withPermission(<ApprovalDetailRoute />, ["approval.view", "approval.approve"], "any") },
      { path: "/audit-logs", element: withPermission(<AuditLogPage />, ["audittrail.view"]) },
      { path: "/documents", element: withPermission(<DocumentsPage />, ["audit.engagement.view", "observation.view", "capa.view"], "any") },
      { path: "/branches", element: withPermission(<BranchListPage />, ["branches.view"]) },
      { path: "/branches/:branchId", element: withPermission(<BranchDetailRoute />, ["branches.view"]) },
      { path: "/capas/dashboard", element: withPermission(<CapaDashboardPage />, ["mis.view"]) },
      { path: "/capas", element: withPermission(<CapaListPage />, ["capa.view"]) },
      { path: "/capas/:capaId", element: withPermission(<CapaDetailRoute />, ["capa.view"]) },
      { path: "/edp-audits", element: withPermission(<EdpAuditListPage />, ["audit.engagement.view"]) },
      { path: "/edp-audits/:auditId", element: withPermission(<EdpAuditDetailRoute />, ["audit.engagement.view"]) },
      { path: "/edp-audits/:auditId/scoring", element: withPermission(<EdpAuditScoringRoute />, ["audit.engagement.view"]) },
      { path: "/internal-audits", element: withPermission(<InternalAuditListPage />, ["audit.engagement.view"]) },
      { path: "/internal-audits/:auditId", element: withPermission(<InternalAuditDetailRoute />, ["audit.engagement.view"]) },
      { path: "/internal-audits/:auditId/checklist-responses", element: withPermission(<InternalAuditChecklistRoute />, ["audit.engagement.view"]) },
      { path: "/observations", element: withPermission(<ObservationRegisterPage />, ["observation.view"]) },
      { path: "/observations/:observationId", element: withPermission(<ObservationDetailRoute />, ["observation.view"]) },
      { path: "/repository/circulars", element: withPermission(<CircularRepositoryPage />, ["compliance.map"]) },
      { path: "/repository/policies", element: withPermission(<PolicyRepositoryPage />, ["compliance.map"]) },
      { path: "/repository/:documentId/edit", element: withPermission(<RepositoryFormRoute />, ["compliance.map"]) },
      { path: "/repository/history/:documentCode", element: withPermission(<RepositoryHistoryRoute />, ["compliance.map"]) },
      { path: "/repository/mappings", element: withPermission(<RepositoryMappingPage />, ["compliance.map"]) },
      { path: "/reports", element: withPermission(<ReportsListPage />, ["reports.view"]) },
      { path: "/reports/history", element: withPermission(<ReportHistoryPage />, ["reports.view"]) },
      { path: "/checklists", element: withPermission(<ChecklistListPage />, ["audit.plan.view"]) },
      { path: "/checklists/new", element: withPermission(<ChecklistBuilderPage />, ["audit.plan.create"]) },
      { path: "/checklists/:checklistId/builder", element: withPermission(<ChecklistBuilderRoute />, ["audit.plan.view"]) },
      { path: "/checklists/:checklistCode/versions", element: withPermission(<ChecklistVersionHistoryRoute />, ["audit.plan.view"]) },
      { path: "/planning/audit-universe", element: withPermission(<AuditUniversePage />, ["audit.plan.view"]) },
      { path: "/planning/risk-scoring", element: withPermission(<RiskScoringPage />, ["audit.plan.view"]) },
      { path: "/planning/annual-plans", element: withPermission(<AnnualPlanListPage />, ["audit.plan.view"]) },
      { path: "/planning/annual-plans/new", element: withPermission(<AnnualPlanFormPage />, ["audit.plan.create"]) },
      { path: "/planning/annual-plans/:planId/edit", element: withPermission(<AnnualPlanEditRoute />, ["audit.plan.create"]) }
    ]
  },
  {
    path: "/unauthorized",
    element: <UnauthorizedPage />
  },
  {
    path: "*",
    element: <NotFoundPage />
  }
]);
