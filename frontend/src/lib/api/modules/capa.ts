import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type CapaRecord = {
  id: string;
  capaNo: string;
  status: string;
  targetDate: string;
  completionPercent: number;
  linkedBranchId: string;
};

export type CapaFilters = {
  page?: number;
  pageSize?: number;
  branchId?: string;
  status?: string;
  ownerUserId?: string;
  severity?: string;
  search?: string;
};

export function getCapas(filters?: CapaFilters) {
  return getRequest<CapaRecord[]>("/capas", filters);
}

export function getCapa(capaId: string) {
  return getRequest<CapaRecord>(`/capas/${capaId}`);
}

export function createCapa(payload: Record<string, unknown>) {
  return postRequest<CapaRecord, Record<string, unknown>>("/capas", payload);
}

export function updateCapa(capaId: string, payload: Record<string, unknown>) {
  return patchRequest<CapaRecord, Record<string, unknown>>(`/capas/${capaId}`, payload);
}

export function addCapaProgress(capaId: string, payload: Record<string, unknown>) {
  return postRequest<CapaRecord, Record<string, unknown>>(`/capas/${capaId}/progress`, payload);
}

export function requestCapaExtension(capaId: string, payload: Record<string, unknown>) {
  return postRequest<CapaRecord, Record<string, unknown>>(`/capas/${capaId}/extensions`, payload);
}

export function validateCapaClosure(capaId: string, payload: Record<string, unknown>) {
  return postRequest<CapaRecord, Record<string, unknown>>(`/capas/${capaId}/validate`, payload);
}

export function useCapasQuery(filters?: CapaFilters) {
  return useApiQuery({
    queryKey: queryKeys.capas.all(filters),
    queryFn: async () => {
      const response = await getCapas(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useCapaQuery(capaId: string) {
  return useApiQuery({
    queryKey: queryKeys.capas.detail(capaId),
    queryFn: async () => {
      const response = await getCapa(capaId);
      return response.data;
    },
    enabled: Boolean(capaId)
  });
}

export function useCapaMutation() {
  return useApiMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const response = await createCapa(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["capas"] })
  });
}
