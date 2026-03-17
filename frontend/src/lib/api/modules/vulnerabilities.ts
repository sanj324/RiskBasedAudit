import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type VulnerabilityRecord = {
  id: string;
  vulnerabilityTitle: string;
  severity: string;
  status: string;
  targetClosureDate: string;
  branchId: string;
};

export type VulnerabilityFilters = {
  page?: number;
  pageSize?: number;
  branchId?: string;
  severity?: string;
  status?: string;
  ownerUserId?: string;
  search?: string;
};

export function getVulnerabilities(filters?: VulnerabilityFilters) {
  return getRequest<VulnerabilityRecord[]>("/cyber-vapt/vulnerabilities", filters);
}

export function getVulnerability(vulnerabilityId: string) {
  return getRequest<VulnerabilityRecord>(`/cyber-vapt/vulnerabilities/${vulnerabilityId}`);
}

export function createVulnerability(payload: Record<string, unknown>) {
  return postRequest<VulnerabilityRecord, Record<string, unknown>>("/cyber-vapt/vulnerabilities", payload);
}

export function updateVulnerability(vulnerabilityId: string, payload: Record<string, unknown>) {
  return patchRequest<VulnerabilityRecord, Record<string, unknown>>(`/cyber-vapt/vulnerabilities/${vulnerabilityId}`, payload);
}

export function retestVulnerability(vulnerabilityId: string, payload: Record<string, unknown>) {
  return postRequest<VulnerabilityRecord, Record<string, unknown>>(`/cyber-vapt/vulnerabilities/${vulnerabilityId}/retest`, payload);
}

export function useVulnerabilitiesQuery(filters?: VulnerabilityFilters) {
  return useApiQuery({
    queryKey: queryKeys.vulnerabilities.all(filters),
    queryFn: async () => {
      const response = await getVulnerabilities(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useVulnerabilityQuery(vulnerabilityId: string) {
  return useApiQuery({
    queryKey: queryKeys.vulnerabilities.detail(vulnerabilityId),
    queryFn: async () => {
      const response = await getVulnerability(vulnerabilityId);
      return response.data;
    },
    enabled: Boolean(vulnerabilityId)
  });
}

export function useVulnerabilityMutation() {
  return useApiMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const response = await createVulnerability(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["vulnerabilities"] })
  });
}
