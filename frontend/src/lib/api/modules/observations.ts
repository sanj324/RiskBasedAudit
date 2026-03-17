import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type ObservationRecord = {
  id: string;
  observationNo: string;
  title: string;
  severity: string;
  status: string;
  dueDate: string;
  linkedBranchId: string;
};

export type ObservationFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: string;
  severity?: string;
  status?: string;
  ownerUserId?: string;
  reviewerUserId?: string;
};

export function getObservations(filters?: ObservationFilters) {
  return getRequest<ObservationRecord[]>("/observations", filters);
}

export function getObservation(observationId: string) {
  return getRequest<ObservationRecord>(`/observations/${observationId}`);
}

export function createObservation(payload: Record<string, unknown>) {
  return postRequest<ObservationRecord, Record<string, unknown>>("/observations", payload);
}

export function updateObservation(observationId: string, payload: Record<string, unknown>) {
  return patchRequest<ObservationRecord, Record<string, unknown>>(`/observations/${observationId}`, payload);
}

export function transitionObservation(observationId: string, action: "submit" | "reopen" | "request-closure" | "close", payload?: Record<string, unknown>) {
  return postRequest<ObservationRecord, Record<string, unknown>>(`/observations/${observationId}/${action}`, payload ?? {});
}

export function useObservationsQuery(filters?: ObservationFilters) {
  return useApiQuery({
    queryKey: queryKeys.observations.all(filters),
    queryFn: async () => {
      const response = await getObservations(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useObservationQuery(observationId: string) {
  return useApiQuery({
    queryKey: queryKeys.observations.detail(observationId),
    queryFn: async () => {
      const response = await getObservation(observationId);
      return response.data;
    },
    enabled: Boolean(observationId)
  });
}

export function useObservationMutation() {
  return useApiMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const response = await createObservation(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["observations"] })
  });
}
