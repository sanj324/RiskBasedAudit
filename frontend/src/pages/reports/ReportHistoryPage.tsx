import { useQuery } from "@tanstack/react-query";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { getReportHistory } from "@/lib/reports/api";

export function ReportHistoryPage() {
  const historyQuery = useQuery({
    queryKey: ["report-history"],
    queryFn: () => getReportHistory()
  });

  const rows = Array.isArray(historyQuery.data?.data) ? historyQuery.data.data : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Report History"
        title="Export And Run History"
        description="Review generated reports, parameter logging, watermark usage, finalization metadata, and prior export activity."
      />

      <DataTable
        title="Generated Reports"
        rowKey={(row) => row.id}
        data={rows}
        isLoading={historyQuery.isLoading}
        error={historyQuery.error instanceof Error ? historyQuery.error.message : null}
        emptyMessage="No report run history is available."
        columns={[
          { key: "reportCode", header: "Report Code" },
          { key: "format", header: "Format" },
          { key: "status", header: "Status" },
          { key: "fileName", header: "File Name" },
          { key: "rowCount", header: "Rows" },
          {
            key: "requestedBy",
            header: "Requested By",
            render: (row) => row.requestedBy?.fullName ?? "-"
          },
          { key: "generatedAt", header: "Generated At" }
        ]}
      />
    </div>
  );
}
