import { useApiMutation, useApiQuery, getRequest, patchRequest, postRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

export type AuditableUnit = {
  id: string;
  code: string;
  name: string;
  classification: string;
  frequencyModel: string;
  reviewerUserId?: string | null;
  manpowerDays: number;
  status?: string;
};

export type AnnualAuditPlan = {
  id: string;
  code: string;
  title: string;
  planYear: number;
  status: string;
  totalUnits?: number;
  totalManpowerDays?: number;
};

export type AuditPlanFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  planYear?: number;
  status?: string;
  branchId?: string;
};

export function getAuditUniverse(filters?: AuditPlanFilters) {
  return getRequest<AuditableUnit[]>("/planning/audit-universe", filters);
}

export function getRiskAssessments(filters?: Pick<AuditPlanFilters, "planYear" | "branchId">) {
  return getRequest<Array<Record<string, unknown>>>("/planning/risk-assessments", filters);
}

export function getAnnualPlans(filters?: AuditPlanFilters) {
  return getRequest<AnnualAuditPlan[]>("/planning/annual-plans", filters);
}

export function getAnnualPlan(planId: string) {
  return getRequest<AnnualAuditPlan>(`/planning/annual-plans/${planId}`);
}

export function createAnnualPlan(payload: Record<string, unknown>) {
  return postRequest<AnnualAuditPlan, Record<string, unknown>>("/planning/annual-plans", payload);
}

export function generateAnnualPlan(payload: Record<string, unknown>) {
  return postRequest<AnnualAuditPlan, Record<string, unknown>>("/planning/annual-plans/generate", payload);
}

export function updateAnnualPlan(planId: string, payload: Record<string, unknown>) {
  return patchRequest<AnnualAuditPlan, Record<string, unknown>>(`/planning/annual-plans/${planId}`, payload);
}

export function submitAnnualPlan(planId: string) {
  return postRequest<AnnualAuditPlan, Record<string, never>>(`/planning/annual-plans/${planId}/submit`, {});
}

export function approveAnnualPlan(planId: string, reviewRemarks: string) {
  return postRequest<AnnualAuditPlan, { reviewRemarks: string }>(`/planning/annual-plans/${planId}/approve`, {
    reviewRemarks
  });
}

export function useAuditUniverseQuery(filters?: AuditPlanFilters) {
  return useApiQuery({
    queryKey: queryKeys.auditPlans.universe(filters),
    queryFn: async () => {
      const response = await getAuditUniverse(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useAnnualPlansQuery(filters?: AuditPlanFilters) {
  return useApiQuery({
    queryKey: queryKeys.auditPlans.annualPlans(filters),
    queryFn: async () => {
      const response = await getAnnualPlans(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useAnnualPlanQuery(planId: string) {
  return useApiQuery({
    queryKey: queryKeys.auditPlans.annualPlan(planId),
    queryFn: async () => {
      const response = await getAnnualPlan(planId);
      return response.data;
    },
    enabled: Boolean(planId)
  });
}

export function useAnnualPlanMutation() {
  return useApiMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const response = await createAnnualPlan(payload);
      return response.data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["annual-plans"] })
  });
}
