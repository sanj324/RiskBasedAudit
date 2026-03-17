import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type BranchRecord = {
  id: string;
  branchCode: string;
  branchName: string;
  branchType: string;
  branchStatus: string;
  riskCategory: string;
  regionId?: string | null;
  regionName?: string | null;
  zoneName?: string | null;
  state?: string | null;
  city?: string | null;
  isActive: boolean;
};

export type BranchFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchType?: string;
  branchStatus?: string;
  riskCategory?: string;
  regionId?: string;
  isActive?: boolean;
};

export type BranchPayload = Partial<BranchRecord> & {
  reason?: string;
};

export function getBranches(filters?: BranchFilters) {
  return getRequest<BranchRecord[]>("/master/branches", filters);
}

export function getBranch(branchId: string) {
  return getRequest<BranchRecord>(`/master/branches/${branchId}`);
}

export function getBranchHierarchy() {
  return getRequest<Array<Record<string, unknown>>>("/master/branches/hierarchy");
}

export function createBranch(payload: BranchPayload) {
  return postRequest<BranchRecord, BranchPayload>("/master/branches", payload);
}

export function updateBranch(branchId: string, payload: BranchPayload) {
  return patchRequest<BranchRecord, BranchPayload>(`/master/branches/${branchId}`, payload);
}

export function useBranchesQuery(filters?: BranchFilters) {
  return useApiQuery({
    queryKey: queryKeys.branches.all(filters),
    queryFn: async () => {
      const response = await getBranches(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useBranchQuery(branchId: string) {
  return useApiQuery({
    queryKey: queryKeys.branches.detail(branchId),
    queryFn: async () => {
      const response = await getBranch(branchId);
      return response.data;
    },
    enabled: Boolean(branchId)
  });
}

export function useBranchHierarchyQuery() {
  return useApiQuery({
    queryKey: ["branch-hierarchy"],
    queryFn: async () => {
      const response = await getBranchHierarchy();
      return response.data;
    }
  });
}

export function useCreateBranchMutation() {
  return useApiMutation({
    mutationFn: async (payload: BranchPayload) => {
      const response = await createBranch(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["branches"] })
  });
}

export function useUpdateBranchMutation(branchId: string) {
  return useApiMutation({
    mutationFn: async (payload: BranchPayload) => {
      const response = await updateBranch(branchId, payload);
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["branches"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.branches.detail(branchId) });
    }
  });
}
