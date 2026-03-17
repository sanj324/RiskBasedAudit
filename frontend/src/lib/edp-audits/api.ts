import { api } from "@/lib/axios";

export type EdpAuditRecord = {
  id: string;
  auditNo: string;
  title: string;
  objective: string;
  scopeSummary: string;
  status: string;
  scorePercent: number;
  branch?: { id: string; branchCode: string; branchName: string } | null;
  auditableUnit?: { id: string; code: string; name: string } | null;
  checklistMaster?: {
    id: string;
    checklistCode: string;
    version: number;
    title: string;
    items?: Array<{
      id: string;
      itemCode: string;
      itemText: string;
      sectionName?: string | null;
      weight: number;
      responseType: string;
    }>;
  } | null;
  checklistResponses: Array<{
    id: string;
    checklistItemId: string;
    responseValue?: string | null;
    complianceNarrative?: string | null;
    scoreAwarded?: number | null;
    evidenceReference?: string | null;
    checklistItem: {
      id: string;
      itemCode: string;
      itemText: string;
      weight: number;
      sectionName?: string | null;
    };
  }>;
  evidenceItems: Array<{
    id: string;
    title: string;
    evidenceType: string;
    fileReference: string;
    createdAt: string;
    uploadedBy?: { fullName: string } | null;
  }>;
  findings: Array<{
    id: string;
    title: string;
    domainArea: string;
    observationText: string;
    severity: string;
    recommendation: string;
    status: string;
  }>;
  _count?: {
    checklistResponses: number;
    findings: number;
    evidenceItems: number;
  };
};

export async function getEdpAudits(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: EdpAuditRecord[]; meta?: unknown }>("/edp-audits", {
    params
  });
  return response.data;
}

export async function getEdpAuditDetail(auditId: string) {
  const response = await api.get<{ success: boolean; data: EdpAuditRecord }>(`/edp-audits/${auditId}`);
  return response.data;
}

export async function createEdpAudit(payload: Record<string, unknown>) {
  const response = await api.post("/edp-audits", payload);
  return response.data;
}

export async function saveEdpChecklistResponses(auditId: string, responses: Array<Record<string, unknown>>) {
  const response = await api.post(`/edp-audits/${auditId}/checklist-responses`, { responses });
  return response.data;
}

export async function addEdpEvidence(auditId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/edp-audits/${auditId}/evidence`, payload);
  return response.data;
}

export async function addEdpFinding(auditId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/edp-audits/${auditId}/findings`, payload);
  return response.data;
}

export async function updateEdpFindingStatus(auditId: string, findingId: string, status: string) {
  const response = await api.patch(`/edp-audits/${auditId}/findings/${findingId}/status`, { status });
  return response.data;
}

export async function startEdpAudit(auditId: string) {
  const response = await api.post(`/edp-audits/${auditId}/start`);
  return response.data;
}

export async function submitEdpAuditForReview(auditId: string) {
  const response = await api.post(`/edp-audits/${auditId}/submit-review`);
  return response.data;
}

export async function finalizeEdpAudit(auditId: string) {
  const response = await api.post(`/edp-audits/${auditId}/finalize`);
  return response.data;
}

export async function issueEdpAudit(auditId: string) {
  const response = await api.post(`/edp-audits/${auditId}/issue`);
  return response.data;
}

export async function closeEdpAudit(auditId: string) {
  const response = await api.post(`/edp-audits/${auditId}/close`);
  return response.data;
}

export async function reopenEdpAudit(auditId: string) {
  const response = await api.post(`/edp-audits/${auditId}/reopen`);
  return response.data;
}
