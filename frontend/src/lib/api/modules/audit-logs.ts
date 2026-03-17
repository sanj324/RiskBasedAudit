import { useApiQuery, getRequest, queryKeys } from "@/lib/api";

export type AuditLogRecord = {
  id: string;
  userId?: string | null;
  role?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
  timestamp: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  branchContext: string[];
  success: boolean;
};

export type AuditLogFilters = {
  page?: number;
  pageSize?: number;
  userId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  success?: "true" | "false";
  branchId?: string;
  fromDate?: string;
  toDate?: string;
};

export function getAuditLogs(filters?: AuditLogFilters) {
  return getRequest<AuditLogRecord[]>("/audit-logs", filters);
}

export function getAuditLog(auditLogId: string) {
  return getRequest<AuditLogRecord>(`/audit-logs/${auditLogId}`);
}

export function getSystemLogs(filters?: AuditLogFilters) {
  return getRequest<Array<Record<string, unknown>>>("/audit-logs/system", filters);
}

export function useAuditLogsQuery(filters?: AuditLogFilters) {
  return useApiQuery({
    queryKey: queryKeys.auditLogs.all(filters),
    queryFn: async () => {
      const response = await getAuditLogs(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}

export function useAuditLogQuery(auditLogId: string) {
  return useApiQuery({
    queryKey: queryKeys.auditLogs.detail(auditLogId),
    queryFn: async () => {
      const response = await getAuditLog(auditLogId);
      return response.data;
    },
    enabled: Boolean(auditLogId)
  });
}

export function useSystemLogsQuery(filters?: AuditLogFilters) {
  return useApiQuery({
    queryKey: queryKeys.auditLogs.system(filters),
    queryFn: async () => {
      const response = await getSystemLogs(filters);
      return { items: response.data, meta: response.meta };
    }
  });
}
