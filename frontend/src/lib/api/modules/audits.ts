import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type AuditRecord = {
  id: string;
  auditNo?: string;
  title: string;
  objective?: string;
  scopeSummary?: string;
  status: string;
  branchId: string;
  createdAt?: string;
};

export type AuditFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: string;
  status?: string;
  reviewerUserId?: string;
};

export function getAudits(filters?: AuditFilters) {
  return getRequest<AuditRecord[]>("/internal-audits", filters);
}

export function getAudit(auditId: string) {
  return getRequest<AuditRecord>(`/internal-audits/${auditId}`);
}

export function createAudit(payload: Record<string, unknown>) {
  return postRequest<AuditRecord, Record<string, unknown>>("/internal-audits", payload);
}

export function updateAudit(auditId: string, payload: Record<string, unknown>) {
  return patchRequest<AuditRecord, Record<string, unknown>>(`/internal-audits/${auditId}`, payload);
}

export function assignAuditUsers(auditId: string, payload: Record<string, unknown>) {
  return postRequest<AuditRecord, Record<string, unknown>>(`/internal-audits/${auditId}/assignments`, payload);
}

export function useAuditsQuery(filters?: AuditFilters) {
  return useApiQuery({
    queryKey: queryKeys.audits.all(filters),
    queryFn: async () => {
      const response = await getAudits(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useAuditQuery(auditId: string) {
  return useApiQuery({
    queryKey: queryKeys.audits.detail(auditId),
    queryFn: async () => {
      const response = await getAudit(auditId);
      return response.data;
    },
    enabled: Boolean(auditId)
  });
}

export function useCreateAuditMutation() {
  return useApiMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const response = await createAudit(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["audits"] })
  });
}
