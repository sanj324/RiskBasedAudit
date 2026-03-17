import { useApiMutation, useApiQuery, getRequest, postRequest, queryKeys } from "@/lib/api";
import { api } from "@/lib/axios";

export type ReportCatalogItem = {
  code: string;
  label: string;
};

export type ReportRunLogRecord = {
  id: string;
  reportCode: string;
  format: string;
  status: string;
  fileName: string;
  rowCount: number;
  generatedAt: string;
};

export type ReportFilters = {
  fromDate?: string;
  toDate?: string;
  branchId?: string;
  regionId?: string;
  severity?: string;
  status?: string;
  ownerUserId?: string;
  reviewerUserId?: string;
};

export type GenerateReportRequest = {
  reportCode: string;
  format: "PDF" | "EXCEL";
  watermarkText?: string;
  isFinal?: boolean;
  signedByUserId?: string | null;
  filters: ReportFilters;
};

export function getReportsCatalog() {
  return getRequest<ReportCatalogItem[]>("/reports/catalog");
}

export function getReportHistory(filters?: Record<string, unknown>) {
  return getRequest<ReportRunLogRecord[]>("/reports/history", filters);
}

export async function generateReport(payload: GenerateReportRequest) {
  const response = await api.post("/reports/generate", payload, {
    responseType: "blob"
  });

  return {
    blob: response.data as Blob,
    fileName:
      response.headers["content-disposition"]?.split("filename=")?.[1]?.replaceAll('"', "") ??
      `report-${Date.now()}`
  };
}

export function useReportsCatalogQuery() {
  return useApiQuery({
    queryKey: queryKeys.reports.catalog,
    queryFn: async () => {
      const response = await getReportsCatalog();
      return response.data;
    }
  });
}

export function useReportHistoryQuery(filters?: Record<string, unknown>) {
  return useApiQuery({
    queryKey: queryKeys.reports.history(filters),
    queryFn: async () => {
      const response = await getReportHistory(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useGenerateReportMutation() {
  return useApiMutation({
    mutationFn: generateReport
  });
}
