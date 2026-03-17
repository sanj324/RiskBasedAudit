import { api } from "@/lib/axios";

export type BranchRecord = {
  id: string;
  branchCode: string;
  branchName: string;
  branchType: string;
  branchStatus: string;
  riskCategory: string;
  city?: string | null;
  state?: string | null;
  zoneName?: string | null;
  businessSegment?: string | null;
  isActive: boolean;
  region?: {
    id: string;
    regionCode: string;
    regionName: string;
  } | null;
  organization?: {
    id: string;
    name: string;
  } | null;
  changeRequests?: Array<{
    id: string;
    action: string;
    submittedAt: string;
  }>;
};

export type BranchListResponse = {
  success: boolean;
  data: BranchRecord[];
  meta?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type BranchHierarchyResponse = {
  success: boolean;
  data: Array<{
    id: string;
    code: string;
    name: string;
    branches: Array<{ id: string; branchCode: string; branchName: string }>;
    regions: Array<{
      id: string;
      regionCode: string;
      regionName: string;
      branches: BranchRecord[];
    }>;
  }>;
};

export type BranchChangeRequest = {
  id: string;
  action: string;
  status: string;
  submittedAt: string;
  maker?: {
    fullName: string;
    email: string;
  };
  branch?: BranchRecord | null;
};

export async function getBranches(params?: Record<string, string | number | boolean | undefined>) {
  const response = await api.get<BranchListResponse>("/master/branches", { params });
  return response.data;
}

export async function getBranchDetail(branchId: string) {
  const response = await api.get<{ success: boolean; data: BranchRecord & { changeRequests: BranchChangeRequest[] } }>(
    `/master/branches/${branchId}`
  );
  return response.data;
}

export async function getBranchHierarchy() {
  const response = await api.get<BranchHierarchyResponse>("/master/branches/hierarchy");
  return response.data;
}

export async function createBranch(payload: Record<string, unknown>) {
  const response = await api.post("/master/branches", payload);
  return response.data;
}

export async function updateBranch(branchId: string, payload: Record<string, unknown>) {
  const response = await api.patch(`/master/branches/${branchId}`, payload);
  return response.data;
}

export async function getPendingBranchChangeRequests() {
  const response = await api.get<{ success: boolean; data: BranchChangeRequest[] }>("/master/branches/change-requests");
  return response.data;
}
