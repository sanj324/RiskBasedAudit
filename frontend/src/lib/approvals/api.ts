import { api } from "@/lib/axios";

export type ApprovalRequestRecord = {
  id: string;
  requestCode: string;
  module: string;
  requestType: string;
  targetEntityType: string;
  targetEntityId?: string | null;
  actionLabel: string;
  status: string;
  submittedAt: string;
  decidedAt?: string | null;
  rejectionRemarks?: string | null;
  escalationLevel: number;
  slaDueAt?: string | null;
  ageingHours: number;
  slaBreached: boolean;
  beforeSnapshot?: Record<string, unknown> | null;
  afterSnapshot?: Record<string, unknown> | null;
  decisionMetadata?: Record<string, unknown> | null;
  maker?: { id: string; fullName: string; email: string } | null;
  currentApprover?: { id: string; fullName: string; email: string } | null;
  history: Array<{
    id: string;
    decisionType: string;
    remarks?: string | null;
    actedAt: string;
    actor?: { id: string; fullName: string; email: string } | null;
  }>;
};

export async function getApprovalRequests(params?: Record<string, string | number | boolean | undefined>) {
  const response = await api.get<{ success: boolean; data: ApprovalRequestRecord[]; meta?: unknown }>("/approvals", {
    params
  });
  return response.data;
}

export async function getApprovalRequestDetail(requestId: string) {
  const response = await api.get<{ success: boolean; data: ApprovalRequestRecord }>(`/approvals/${requestId}`);
  return response.data;
}

export async function approveApprovalRequest(requestId: string, remarks: string) {
  const response = await api.post(`/approvals/${requestId}/approve`, { remarks });
  return response.data;
}

export async function rejectApprovalRequest(requestId: string, remarks: string) {
  const response = await api.post(`/approvals/${requestId}/reject`, { remarks });
  return response.data;
}

export async function escalateApprovalRequest(
  requestId: string,
  payload: { remarks: string; newApproverUserId?: string; slaDueAt?: string }
) {
  const response = await api.post(`/approvals/${requestId}/escalate`, payload);
  return response.data;
}
