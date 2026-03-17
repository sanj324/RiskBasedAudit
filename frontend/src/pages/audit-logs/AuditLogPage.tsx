import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { AuditLogDetailViewer } from "@/components/audit-logs/AuditLogDetailViewer";
import { AuditLogFilters } from "@/components/audit-logs/AuditLogFilters";
import { getAuditLogDetail, getAuditLogs, getSystemLogs, type AuditLogFilters as AuditLogFiltersType } from "@/lib/audit-logs/api";

export function AuditLogPage() {
  const [filters, setFilters] = useState<AuditLogFiltersType>({});
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);

  const auditLogsQuery = useQuery({
    queryKey: ["audit-logs", filters],
    queryFn: () => getAuditLogs(filters)
  });

  const selectedLogQuery = useQuery({
    queryKey: ["audit-log-detail", selectedLogId],
    queryFn: () => getAuditLogDetail(selectedLogId!),
    enabled: Boolean(selectedLogId)
  });

  const systemLogsQuery = useQuery({
    queryKey: ["system-logs"],
    queryFn: () => getSystemLogs({ page: 1, pageSize: 10 })
  });

  const rows = Array.isArray(auditLogsQuery.data?.data) ? auditLogsQuery.data.data : [];
  const systemRows = Array.isArray(systemLogsQuery.data?.data) ? systemLogsQuery.data.data : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit Trail"
        title="Audit Trail And System Logs"
        description="Search user activity, lifecycle changes, approvals, evidence actions, export attempts, and error/system events with branch-aware governance controls."
      />

      <AuditLogFilters value={filters} onChange={setFilters} />

      <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <DataTable
          title="Audit Log Register"
          rowKey={(row) => row.id}
          data={rows}
          isLoading={auditLogsQuery.isLoading}
          error={auditLogsQuery.error instanceof Error ? auditLogsQuery.error.message : null}
          emptyMessage="No audit log entries matched the selected criteria."
          columns={[
            { key: "timestamp", header: "Timestamp" },
            { key: "action", header: "Action" },
            { key: "entityType", header: "Entity Type" },
            { key: "entityId", header: "Entity Id" },
            {
              key: "success",
              header: "Outcome",
              render: (row) => (row.success ? "Success" : "Failure")
            },
            {
              key: "open",
              header: "Detail",
              render: (row) => (
                <button
                  type="button"
                  onClick={() => setSelectedLogId(String(row.id))}
                  className="rounded-lg border border-border px-3 py-1 text-xs font-medium text-slate-700"
                >
                  View
                </button>
              )
            }
          ]}
        />

        <AuditLogDetailViewer item={(selectedLogQuery.data?.data as Record<string, unknown>) ?? null} />
      </section>

      <DataTable
        title="Recent System Logs"
        rowKey={(row) => row.id}
        data={systemRows}
        isLoading={systemLogsQuery.isLoading}
        error={systemLogsQuery.error instanceof Error ? systemLogsQuery.error.message : null}
        emptyMessage="No recent system logs are available."
        columns={[
          { key: "timestamp", header: "Timestamp" },
          { key: "level", header: "Level" },
          { key: "eventType", header: "Event Type" },
          { key: "message", header: "Message" }
        ]}
      />
    </div>
  );
}
