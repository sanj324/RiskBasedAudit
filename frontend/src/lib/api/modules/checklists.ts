import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type ChecklistRecord = {
  id: string;
  checklistCode: string;
  title: string;
  checklistType: string;
  version: number;
  status: string;
  effectiveFrom?: string | null;
  publishedAt?: string | null;
};

export type ChecklistFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  checklistType?: string;
  status?: string;
};

export function getChecklists(filters?: ChecklistFilters) {
  return getRequest<ChecklistRecord[]>("/master/checklists", filters);
}

export function getChecklist(checklistId: string) {
  return getRequest<ChecklistRecord>(`/master/checklists/${checklistId}`);
}

export function getChecklistVersions(checklistCode: string) {
  return getRequest<ChecklistRecord[]>(`/master/checklists/${checklistCode}/versions`);
}

export function createChecklist(payload: Record<string, unknown>) {
  return postRequest<ChecklistRecord, Record<string, unknown>>("/master/checklists", payload);
}

export function updateChecklist(checklistId: string, payload: Record<string, unknown>) {
  return patchRequest<ChecklistRecord, Record<string, unknown>>(`/master/checklists/${checklistId}`, payload);
}

export function publishChecklist(checklistId: string, payload: Record<string, unknown>) {
  return postRequest<ChecklistRecord, Record<string, unknown>>(`/master/checklists/${checklistId}/publish`, payload);
}

export function useChecklistsQuery(filters?: ChecklistFilters) {
  return useApiQuery({
    queryKey: queryKeys.checklists.all(filters),
    queryFn: async () => {
      const response = await getChecklists(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useChecklistQuery(checklistId: string) {
  return useApiQuery({
    queryKey: queryKeys.checklists.detail(checklistId),
    queryFn: async () => {
      const response = await getChecklist(checklistId);
      return response.data;
    },
    enabled: Boolean(checklistId)
  });
}

export function useChecklistVersionsQuery(checklistCode: string) {
  return useApiQuery({
    queryKey: queryKeys.checklists.versions(checklistCode),
    queryFn: async () => {
      const response = await getChecklistVersions(checklistCode);
      return response.data;
    },
    enabled: Boolean(checklistCode)
  });
}

export function useChecklistMutation() {
  return useApiMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const response = await createChecklist(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["checklists"] })
  });
}
