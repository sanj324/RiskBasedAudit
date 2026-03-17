import { api } from "@/lib/axios";

export type AuditableUnitRecord = {
  id: string;
  code: string;
  name: string;
  classification: string;
  auditableEntityType: string;
  frequencyModel: string;
  manpowerDays: number;
  isThematicEligible: boolean;
  isSurpriseEligible: boolean;
  status: string;
  branch?: { id: string; branchCode: string; branchName: string } | null;
  reviewer?: { id: string; fullName: string } | null;
  riskAssessments?: Array<{ weightedRiskScore: number; recommendedFrequency: string }>;
};

export type AnnualPlanRecord = {
  id: string;
  code: string;
  planYear: number;
  title: string;
  status: string;
  totalUnits: number;
  totalManpowerDays: number;
  submittedAt?: string | null;
  approvedAt?: string | null;
  preparedBy?: { fullName: string } | null;
  approvedBy?: { fullName: string } | null;
  items: Array<{
    id: string;
    auditableUnit: { id: string; name: string; code: string; frequencyModel: string };
    branch?: { id: string; branchCode: string; branchName: string } | null;
    auditNature: string;
    calculatedRiskScore: number;
    manpowerDays: number;
    scheduledMonth?: number | null;
    scheduledQuarter?: string | null;
    reviewer?: { id: string; fullName: string } | null;
    status: string;
    rationale?: string | null;
  }>;
};

export type PlanningDashboardData = {
  summary: {
    planYear: number;
    totalPlans: number;
    approvedPlans: number;
    pendingApprovalPlans: number;
    totalPlannedAudits: number;
    totalManpowerDays: number;
    overdueAuditPlans: number;
    thematicAudits: number;
    surpriseAudits: number;
  };
  overdueItems: Array<{
    id: string;
    auditableUnit: { name: string; code: string };
    branch?: { branchCode: string; branchName: string } | null;
    plannedEndDate?: string | null;
    status: string;
  }>;
  monthlySchedule: Record<string, number>;
};

export async function getAuditUniverse(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: AuditableUnitRecord[]; meta?: unknown }>(
    "/planning/audit-universe",
    { params }
  );
  return response.data;
}

export async function createAuditableUnit(payload: Record<string, unknown>) {
  const response = await api.post("/planning/audit-universe", payload);
  return response.data;
}

export async function getRiskAssessments(planYear?: number) {
  const response = await api.get<{ success: boolean; data: Array<Record<string, unknown>> }>(
    "/planning/risk-assessments",
    { params: { planYear } }
  );
  return response.data;
}

export async function createRiskAssessment(payload: Record<string, unknown>) {
  const response = await api.post("/planning/risk-assessments", payload);
  return response.data;
}

export async function getAnnualPlans(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: AnnualPlanRecord[]; meta?: unknown }>(
    "/planning/annual-plans",
    { params }
  );
  return response.data;
}

export async function getAnnualPlan(planId: string) {
  const response = await api.get<{ success: boolean; data: AnnualPlanRecord }>(`/planning/annual-plans/${planId}`);
  return response.data;
}

export async function createAnnualPlan(payload: Record<string, unknown>) {
  const response = await api.post("/planning/annual-plans", payload);
  return response.data;
}

export async function generateAnnualPlan(payload: Record<string, unknown>) {
  const response = await api.post("/planning/annual-plans/generate", payload);
  return response.data;
}

export async function updateAnnualPlan(planId: string, payload: Record<string, unknown>) {
  const response = await api.patch(`/planning/annual-plans/${planId}`, payload);
  return response.data;
}

export async function submitAnnualPlan(planId: string) {
  const response = await api.post(`/planning/annual-plans/${planId}/submit`);
  return response.data;
}

export async function approveAnnualPlan(planId: string, reviewRemarks: string) {
  const response = await api.post(`/planning/annual-plans/${planId}/approve`, { reviewRemarks });
  return response.data;
}

export async function rejectAnnualPlan(planId: string, reviewRemarks: string) {
  const response = await api.post(`/planning/annual-plans/${planId}/reject`, { reviewRemarks });
  return response.data;
}

export async function getPlanningDashboard(planYear?: number) {
  const response = await api.get<{ success: boolean; data: PlanningDashboardData }>("/planning/dashboard", {
    params: { planYear }
  });
  return response.data;
}
