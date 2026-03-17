import { api } from "@/lib/axios";

export type ChecklistItemRecord = {
  id: string;
  itemCode: string;
  sectionName?: string | null;
  itemText: string;
  guidanceText?: string | null;
  mandatoryFlag: boolean;
  responseType: string;
  weight: number;
  evidenceRequired: boolean;
  regulatoryReference?: string | null;
  policyReference?: string | null;
  displayOrder: number;
  activeFlag: boolean;
};

export type ChecklistRecord = {
  id: string;
  checklistCode: string;
  title: string;
  checklistType: string;
  version: number;
  status: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  publishedAt?: string | null;
  totalWeight: number;
  description?: string | null;
  items: ChecklistItemRecord[];
  publicationRequests?: Array<{
    id: string;
    status: string;
    submittedAt: string;
    maker?: { fullName: string } | null;
    checker?: { fullName: string } | null;
  }>;
};

export async function getChecklists(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: ChecklistRecord[]; meta?: unknown }>(
    "/master/checklists",
    { params }
  );
  return response.data;
}

export async function getChecklistDetail(checklistId: string) {
  const response = await api.get<{ success: boolean; data: ChecklistRecord }>(
    `/master/checklists/${checklistId}`
  );
  return response.data;
}

export async function getChecklistVersions(checklistCode: string) {
  const response = await api.get<{ success: boolean; data: ChecklistRecord[] }>(
    `/master/checklists/versions/${checklistCode}`
  );
  return response.data;
}

export async function createChecklist(payload: Record<string, unknown>) {
  const response = await api.post("/master/checklists", payload);
  return response.data;
}

export async function updateChecklist(checklistId: string, payload: Record<string, unknown>) {
  const response = await api.patch(`/master/checklists/${checklistId}`, payload);
  return response.data;
}

export async function requestChecklistPublish(checklistId: string, payload: { effectiveFrom: string; reviewRemarks?: string }) {
  const response = await api.post(`/master/checklists/${checklistId}/publish`, payload);
  return response.data;
}

export async function approveChecklistPublish(checklistId: string, reviewRemarks: string) {
  const response = await api.post(`/master/checklists/${checklistId}/publish/approve`, { reviewRemarks });
  return response.data;
}

export async function rejectChecklistPublish(checklistId: string, reviewRemarks: string) {
  const response = await api.post(`/master/checklists/${checklistId}/publish/reject`, { reviewRemarks });
  return response.data;
}
