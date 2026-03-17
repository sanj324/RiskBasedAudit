import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type ConcurrentAuditRecord = {
  id: string;
  auditNo?: string;
  title: string;
  status: string;
  branchId?: string | null;
  reviewerUserId?: string | null;
};

export type ConcurrentAuditFilters = {
  page?: number;
  pageSize?: number;
  branchId?: string;
  status?: string;
  reviewerUserId?: string;
  search?: string;
};

export function getConcurrentAudits(filters?: ConcurrentAuditFilters) {
  return getRequest<ConcurrentAuditRecord[]>("/concurrent-audits", filters);
}

export function getConcurrentAudit(auditId: string) {
  return getRequest<ConcurrentAuditRecord>(`/concurrent-audits/${auditId}`);
}

export function createConcurrentAudit(payload: Record<string, unknown>) {
  return postRequest<ConcurrentAuditRecord, Record<string, unknown>>("/concurrent-audits", payload);
}

export function updateConcurrentAudit(auditId: string, payload: Record<string, unknown>) {
  return patchRequest<ConcurrentAuditRecord, Record<string, unknown>>(`/concurrent-audits/${auditId}`, payload);
}

export function useConcurrentAuditsQuery(filters?: ConcurrentAuditFilters) {
  return useApiQuery({
    queryKey: queryKeys.concurrentAudit.all(filters),
    queryFn: async () => {
      const response = await getConcurrentAudits(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useConcurrentAuditQuery(auditId: string) {
  return useApiQuery({
    queryKey: queryKeys.concurrentAudit.detail(auditId),
    queryFn: async () => {
      const response = await getConcurrentAudit(auditId);
      return response.data;
    },
    enabled: Boolean(auditId)
  });
}

export function useConcurrentAuditMutation() {
  return useApiMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const response = await createConcurrentAudit(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["concurrent-audits"] })
  });
}
