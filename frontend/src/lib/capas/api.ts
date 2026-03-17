import { api } from "@/lib/axios";

export type CapaRecord = {
  id: string;
  capaNo: string;
  observationId: string;
  linkedBranchId: string;
  actionPlan: string;
  actionOwnerUserId: string;
  targetDate: string;
  completionPercent: number;
  currentProgressNote?: string | null;
  residualRiskAccepted: boolean;
  residualRiskRemarks?: string | null;
  auditValidationRemarks?: string | null;
  auditValidatedAt?: string | null;
  closureSubmittedAt?: string | null;
  closedAt?: string | null;
  status: string;
  ageingDays: number;
  isOverdue: boolean;
  repeatNonComplianceDetected: boolean;
  linkedBranch: { id: string; branchCode?: string; branchName: string };
  actionOwner: { id: string; fullName: string; email?: string };
  observation: {
    id: string;
    observationNo: string;
    title: string;
    severity: string;
    repeatFindingFlag: boolean;
  };
  progressUpdates?: Array<{
    id: string;
    progressNote: string;
    completionPercent: number;
    evidenceReferences: string[];
    createdAt: string;
    createdBy?: { id: string; fullName: string } | null;
  }>;
  extensionRequests?: Array<{
    id: string;
    requestedTargetDate: string;
    reason: string;
    status: string;
    approverRemarks?: string | null;
    createdAt: string;
  }>;
  lifecycleEvents?: Array<{
    id: string;
    fromStatus?: string | null;
    toStatus: string;
    remarks?: string | null;
    createdAt: string;
    actor?: { fullName: string } | null;
  }>;
};

export async function getCapas(params?: Record<string, string | number | boolean | undefined>) {
  const response = await api.get<{ success: boolean; data: CapaRecord[]; meta?: unknown }>("/capas", { params });
  return response.data;
}

export async function getCapaDetail(capaId: string) {
  const response = await api.get<{ success: boolean; data: CapaRecord }>(`/capas/${capaId}`);
  return response.data;
}

export async function createCapa(payload: Record<string, unknown>) {
  const response = await api.post("/capas", payload);
  return response.data;
}

export async function updateCapa(capaId: string, payload: Record<string, unknown>) {
  const response = await api.patch(`/capas/${capaId}`, payload);
  return response.data;
}

export async function addCapaProgress(capaId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/capas/${capaId}/progress`, payload);
  return response.data;
}

export async function requestCapaExtension(capaId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/capas/${capaId}/extensions`, payload);
  return response.data;
}

export async function reviewCapaExtension(capaId: string, requestId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/capas/${capaId}/extensions/${requestId}/review`, payload);
  return response.data;
}

export async function submitCapaClosure(capaId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/capas/${capaId}/submit-closure`, payload);
  return response.data;
}

export async function validateCapaClosure(capaId: string, auditValidationRemarks: string) {
  const response = await api.post(`/capas/${capaId}/validate`, { auditValidationRemarks });
  return response.data;
}

export async function closeCapa(capaId: string, remarks?: string) {
  const response = await api.post(`/capas/${capaId}/close`, { remarks });
  return response.data;
}

export async function reopenCapa(capaId: string, remarks?: string) {
  const response = await api.post(`/capas/${capaId}/reopen`, { remarks });
  return response.data;
}

export async function getCapaDashboard(branchId?: string) {
  const response = await api.get<{ success: boolean; data: Record<string, unknown> }>("/capas/dashboard", {
    params: { branchId }
  });
  return response.data;
}
