import { useApiMutation, useApiQuery, getRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type ApprovalRecord = {
  id: string;
  requestCode?: string;
  module: string;
  requestType?: string;
  targetEntityType: string;
  actionLabel: string;
  status: string;
  submittedAt?: string;
  decidedAt?: string | null;
};

export type ApprovalFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  module?: string;
  status?: string;
  pendingForMe?: boolean;
};

export function getApprovals(filters?: ApprovalFilters) {
  return getRequest<ApprovalRecord[]>("/approvals", filters);
}

export function getApproval(approvalId: string) {
  return getRequest<ApprovalRecord>(`/approvals/${approvalId}`);
}

export function approveRequest(approvalId: string, remarks: string) {
  return postRequest<ApprovalRecord, { remarks: string }>(`/approvals/${approvalId}/approve`, { remarks });
}

export function rejectRequest(approvalId: string, remarks: string) {
  return postRequest<ApprovalRecord, { remarks: string }>(`/approvals/${approvalId}/reject`, { remarks });
}

export function escalateRequest(approvalId: string, payload: Record<string, unknown>) {
  return postRequest<ApprovalRecord, Record<string, unknown>>(`/approvals/${approvalId}/escalate`, payload);
}

export function useApprovalsQuery(filters?: ApprovalFilters) {
  return useApiQuery({
    queryKey: queryKeys.approvals.all(filters),
    queryFn: async () => {
      const response = await getApprovals(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useApprovalQuery(approvalId: string) {
  return useApiQuery({
    queryKey: queryKeys.approvals.detail(approvalId),
    queryFn: async () => {
      const response = await getApproval(approvalId);
      return response.data;
    },
    enabled: Boolean(approvalId)
  });
}

export function useApproveRequestMutation(approvalId: string) {
  return useApiMutation({
    mutationFn: async (remarks: string) => {
      const response = await approveRequest(approvalId, remarks);
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["approvals"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.approvals.detail(approvalId) });
    }
  });
}
