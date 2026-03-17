import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type EdpAuditRecord = {
  id: string;
  auditNo?: string;
  title: string;
  status: string;
  scorePercent?: number;
  branchId: string;
};

export type EdpAuditFilters = {
  page?: number;
  pageSize?: number;
  branchId?: string;
  status?: string;
  reviewerUserId?: string;
  search?: string;
};

export function getEdpAudits(filters?: EdpAuditFilters) {
  return getRequest<EdpAuditRecord[]>("/edp-audits", filters);
}

export function getEdpAudit(auditId: string) {
  return getRequest<EdpAuditRecord>(`/edp-audits/${auditId}`);
}

export function createEdpAudit(payload: Record<string, unknown>) {
  return postRequest<EdpAuditRecord, Record<string, unknown>>("/edp-audits", payload);
}

export function updateEdpAudit(auditId: string, payload: Record<string, unknown>) {
  return patchRequest<EdpAuditRecord, Record<string, unknown>>(`/edp-audits/${auditId}`, payload);
}

export function useEdpAuditsQuery(filters?: EdpAuditFilters) {
  return useApiQuery({
    queryKey: queryKeys.edpAudits.all(filters),
    queryFn: async () => {
      const response = await getEdpAudits(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useEdpAuditQuery(auditId: string) {
  return useApiQuery({
    queryKey: queryKeys.edpAudits.detail(auditId),
    queryFn: async () => {
      const response = await getEdpAudit(auditId);
      return response.data;
    },
    enabled: Boolean(auditId)
  });
}

export function useEdpAuditMutation() {
  return useApiMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const response = await createEdpAudit(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["edp-audits"] })
  });
}
