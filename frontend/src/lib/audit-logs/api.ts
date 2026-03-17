import { api } from "@/lib/axios";

export type AuditLogFilters = {
  userId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  success?: "true" | "false";
  branchId?: string;
  fromDate?: string;
  toDate?: string;
};

export async function getAuditLogs(params?: AuditLogFilters & { page?: number; pageSize?: number }) {
  const response = await api.get("/audit-logs", { params });
  return response.data;
}

export async function getAuditLogDetail(auditLogId: string) {
  const response = await api.get(`/audit-logs/${auditLogId}`);
  return response.data;
}

export async function getSystemLogs(params?: Record<string, unknown>) {
  const response = await api.get("/audit-logs/system", { params });
  return response.data;
}
