import { api } from "@/lib/axios";

export type DashboardFilters = {
  fromDate?: string;
  toDate?: string;
  branchId?: string;
  regionId?: string;
  auditType?: string;
  severity?: string;
  status?: string;
  ownerUserId?: string;
  reviewerUserId?: string;
};

export type DashboardPayload = {
  kpis: Array<{
    key: string;
    label: string;
    value: number;
    format?: "number" | "percent";
  }>;
  trends: {
    primary: Array<{ label: string; value: number }>;
    secondary?: Array<{ label: string; value: number }>;
  };
  severityDistribution: Array<{ label: string; value: number }>;
  ageing: Array<{ label: string; value: number }>;
  branchDrilldown: Array<Record<string, string | number | null>>;
  heatmap: Array<{
    branchId: string;
    branchName: string;
    regionName: string | null;
    riskScore: number;
    riskCategory: string;
    observationCount?: number;
    overdueCount?: number;
    criticalCount?: number;
  }>;
  reviewerProductivity: Array<{
    reviewerId: string;
    reviewerName: string;
    assigned: number;
    completed: number;
    pending: number;
  }>;
  highlights?: Record<string, unknown>;
};

export async function getDashboard(
  dashboardKey:
    | "executive"
    | "internal-audit"
    | "concurrent-audit"
    | "edp-is"
    | "cyber-vapt"
    | "capa"
    | "branch-risk"
    | "compliance"
    | "audit-committee",
  filters: DashboardFilters
) {
  const response = await api.get<{ success: boolean; data: DashboardPayload }>(`/dashboards/${dashboardKey}`, {
    params: filters
  });

  return response.data.data;
}
