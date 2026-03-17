import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { ReportFiltersForm } from "@/components/reports/ReportFiltersForm";
import { generateReport, getReportCatalog, type ReportFilters } from "@/lib/reports/api";

export function ReportsListPage() {
  const [filters, setFilters] = useState<ReportFilters>({});

  const catalogQuery = useQuery({
    queryKey: ["report-catalog"],
    queryFn: getReportCatalog
  });

  const exportMutation = useMutation({
    mutationFn: generateReport,
    onSuccess: ({ blob, fileName }) => {
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      anchor.click();
      window.URL.revokeObjectURL(url);
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Reporting Engine"
        title="Reports Workspace"
        description="Generate production-grade PDF and Excel outputs with parameter logging, watermark metadata, and controlled export access."
      />

      <ReportFiltersForm value={filters} onChange={setFilters} />

      <DataTable
        title="Available Reports"
        rowKey={(row) => row.code}
        data={catalogQuery.data ?? []}
        isLoading={catalogQuery.isLoading}
        error={catalogQuery.error instanceof Error ? catalogQuery.error.message : null}
        emptyMessage="No report definitions are available."
        columns={[
          { key: "code", header: "Report Code" },
          { key: "label", header: "Report Name" },
          {
            key: "pdf",
            header: "PDF",
            render: (row) => (
              <button
                type="button"
                onClick={() =>
                  exportMutation.mutate({
                    reportCode: row.code,
                    format: "PDF",
                    filters
                  })
                }
                className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-medium text-white"
              >
                Export PDF
              </button>
            )
          },
          {
            key: "excel",
            header: "Excel",
            render: (row) => (
              <button
                type="button"
                onClick={() =>
                  exportMutation.mutate({
                    reportCode: row.code,
                    format: "EXCEL",
                    filters
                  })
                }
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Export Excel
              </button>
            )
          }
        ]}
      />
    </div>
  );
}
