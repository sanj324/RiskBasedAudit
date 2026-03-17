import { api } from "@/lib/axios";

export type ReportCatalogItem = {
  code: string;
  label: string;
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

export async function getReportCatalog() {
  const response = await api.get<{ success: boolean; data: ReportCatalogItem[] }>("/reports/catalog");
  return response.data.data;
}

export async function getReportHistory(params?: Record<string, unknown>) {
  const response = await api.get("/reports/history", { params });
  return response.data;
}

export async function generateReport(payload: {
  reportCode: string;
  format: "PDF" | "EXCEL";
  watermarkText?: string;
  isFinal?: boolean;
  signedByUserId?: string;
  filters: ReportFilters;
}) {
  const response = await api.post("/reports/generate", payload, {
    responseType: "blob"
  });

  const fileName = response.headers["content-disposition"]
    ?.split("filename=")?.[1]
    ?.replaceAll('"', "") ?? `report-${Date.now()}`;

  return {
    blob: response.data as Blob,
    fileName
  };
}
