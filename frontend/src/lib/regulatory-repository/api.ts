import { api } from "@/lib/axios";

export type RepositoryClause = {
  id: string;
  clauseNo: string;
  clauseTitle?: string | null;
  clauseText: string;
  applicability?: string | null;
  complianceLinkage?: string | null;
  displayOrder: number;
  activeFlag: boolean;
};

export type RepositoryDocument = {
  id: string;
  documentCode: string;
  title: string;
  category: string;
  version: number;
  status: string;
  issuingAuthority?: string | null;
  applicability: string;
  complianceLinkage?: string | null;
  description?: string | null;
  effectiveFrom?: string | null;
  supersededAt?: string | null;
  publishedAt?: string | null;
  clauses: RepositoryClause[];
  preparedBy?: { id: string; fullName: string } | null;
  approvedBy?: { id: string; fullName: string } | null;
  publicationRequests?: Array<{
    id: string;
    status: string;
    submittedAt: string;
    maker?: { fullName: string } | null;
    checker?: { fullName: string } | null;
    reviewRemarks?: string | null;
  }>;
};

export async function getRepositoryDocuments(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: RepositoryDocument[]; meta?: unknown }>("/repository", {
    params
  });
  return response.data;
}

export async function getRepositoryDocument(documentId: string) {
  const response = await api.get<{ success: boolean; data: RepositoryDocument }>(`/repository/${documentId}`);
  return response.data;
}

export async function createRepositoryDocument(payload: Record<string, unknown>) {
  const response = await api.post("/repository", payload);
  return response.data;
}

export async function updateRepositoryDocument(documentId: string, payload: Record<string, unknown>) {
  const response = await api.patch(`/repository/${documentId}`, payload);
  return response.data;
}

export async function publishRepositoryDocument(documentId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/repository/${documentId}/publish`, payload);
  return response.data;
}

export async function approveRepositoryDocument(documentId: string, reviewRemarks: string) {
  const response = await api.post(`/repository/${documentId}/approve`, { reviewRemarks });
  return response.data;
}

export async function rejectRepositoryDocument(documentId: string, reviewRemarks: string) {
  const response = await api.post(`/repository/${documentId}/reject`, { reviewRemarks });
  return response.data;
}

export async function getRepositoryHistory(documentCode: string) {
  const response = await api.get<{ success: boolean; data: RepositoryDocument[] }>(`/repository/history/${documentCode}`);
  return response.data;
}

export async function getChecklistClauseMappings(checklistItemId: string) {
  const response = await api.get<{ success: boolean; data: Array<{ id: string; regulatoryClause: RepositoryClause & { regulatoryDocument: RepositoryDocument } }> }>(
    `/repository/mappings/checklist/${checklistItemId}`
  );
  return response.data;
}

export async function updateChecklistClauseMappings(checklistItemId: string, clauseIds: string[]) {
  const response = await api.put(`/repository/mappings/checklist/${checklistItemId}`, { clauseIds });
  return response.data;
}

export async function getObservationClauseMappings(observationId: string) {
  const response = await api.get<{ success: boolean; data: Array<{ id: string; regulatoryClause: RepositoryClause & { regulatoryDocument: RepositoryDocument } }> }>(
    `/repository/mappings/observation/${observationId}`
  );
  return response.data;
}

export async function updateObservationClauseMappings(observationId: string, clauseIds: string[]) {
  const response = await api.put(`/repository/mappings/observation/${observationId}`, { clauseIds });
  return response.data;
}
