import { api } from "@/lib/axios";

export type ObservationRecord = {
  id: string;
  observationNo: string;
  title: string;
  description: string;
  observation: string;
  criteria: string;
  condition: string;
  cause?: string | null;
  effectRiskImplication: string;
  recommendation: string;
  severity: string;
  department: string;
  ownerUserId?: string | null;
  dueDate: string;
  linkedBranchId: string;
  internalAuditExecutionId?: string | null;
  edpAuditExecutionId?: string | null;
  linkedChecklistItemId?: string | null;
  linkedRegulatoryReferences: string[];
  linkedPolicyReferences: string[];
  linkedEvidenceReferences: string[];
  repeatFindingFlag: boolean;
  residualRisk?: string | null;
  managementResponse?: string | null;
  reviewerRemarks?: string | null;
  verificationNotes?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  linkedBranch?: { id: string; branchCode: string; branchName: string } | null;
  owner?: { id: string; fullName: string; email: string } | null;
  internalAuditExecution?: { id: string; auditNo: string; title: string; status: string } | null;
  edpAuditExecution?: { id: string; auditNo: string; title: string; status: string } | null;
  linkedChecklistItem?: { id: string; itemCode: string; itemText: string; sectionName?: string | null } | null;
  lifecycleEvents: Array<{
    id: string;
    fromStatus?: string | null;
    toStatus: string;
    remarks?: string | null;
    createdAt: string;
    actor?: { id: string; fullName: string; email: string } | null;
  }>;
  _count?: {
    lifecycleEvents: number;
  };
};

export async function getObservations(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: ObservationRecord[]; meta?: unknown }>("/observations", {
    params
  });
  return response.data;
}

export async function getObservationDetail(observationId: string) {
  const response = await api.get<{ success: boolean; data: ObservationRecord }>(`/observations/${observationId}`);
  return response.data;
}

export async function createObservation(payload: Record<string, unknown>) {
  const response = await api.post("/observations", payload);
  return response.data;
}

export async function updateObservation(observationId: string, payload: Record<string, unknown>) {
  const response = await api.patch(`/observations/${observationId}`, payload);
  return response.data;
}

export async function updateObservationReviewerRemarks(observationId: string, reviewerRemarks: string) {
  const response = await api.post(`/observations/${observationId}/reviewer-remarks`, { reviewerRemarks });
  return response.data;
}

export async function reviewObservation(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/review`, { remarks });
  return response.data;
}

export async function approveObservation(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/approve`, { remarks });
  return response.data;
}

export async function issueObservation(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/issue`, { remarks });
  return response.data;
}

export async function recordObservationResponse(observationId: string, managementResponse: string) {
  const response = await api.post(`/observations/${observationId}/respond`, { managementResponse });
  return response.data;
}

export async function acceptObservation(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/accept`, { remarks });
  return response.data;
}

export async function startObservationCapa(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/start-capa`, { remarks });
  return response.data;
}

export async function submitObservationClosure(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/submit-closure`, { remarks });
  return response.data;
}

export async function verifyObservation(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/verify`, { remarks });
  return response.data;
}

export async function closeObservation(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/close`, { remarks });
  return response.data;
}

export async function reopenObservation(observationId: string, remarks?: string) {
  const response = await api.post(`/observations/${observationId}/reopen`, { remarks });
  return response.data;
}
