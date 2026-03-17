import { useQuery } from "@tanstack/react-query";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { getCapaDashboard } from "@/lib/capas/api";

export function CapaDashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ["capa-dashboard"],
    queryFn: () => getCapaDashboard()
  });

  const data = dashboardQuery.data?.data as
    | {
        totals: { total: number; overdue: number; highRisk: number; closureSubmitted: number };
        ageing: { current: number; days31to60: number; days61to90: number; days90Plus: number };
        ownerWisePendency: Array<{ label: string; count: number }>;
        branchWisePendency: Array<{ label: string; count: number }>;
        highRiskTracker: Array<Record<string, unknown>>;
        overdueItems: Array<Record<string, unknown>>;
      }
    | undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CAPA Dashboard"
        title="Corrective Action Monitoring"
        description="Track ageing, overdue remediation, owner pendency, branch pendency, and high-risk CAPA validation backlog."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total CAPA" value={String(data?.totals.total ?? 0)} />
        <MetricCard label="Overdue CAPA" value={String(data?.totals.overdue ?? 0)} />
        <MetricCard label="High-Risk CAPA" value={String(data?.totals.highRisk ?? 0)} />
        <MetricCard label="Closure Submitted" value={String(data?.totals.closureSubmitted ?? 0)} />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <DataTable
          title="Owner-wise Pendency"
          rowKey={(row) => String(row.label)}
          data={data?.ownerWisePendency ?? []}
          isLoading={dashboardQuery.isLoading}
          columns={[
            { key: "label", header: "Owner" },
            { key: "count", header: "Pending CAPA" }
          ]}
        />
        <DataTable
          title="Branch-wise Pendency"
          rowKey={(row) => String(row.label)}
          data={data?.branchWisePendency ?? []}
          isLoading={dashboardQuery.isLoading}
          columns={[
            { key: "label", header: "Branch" },
            { key: "count", header: "Pending CAPA" }
          ]}
        />
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}
