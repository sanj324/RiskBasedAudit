import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { getDashboard, type DashboardFilters, type DashboardPayload } from "@/lib/dashboards/api";

import { ChartCard } from "./ChartCard";
import { FilterToolbar } from "./FilterToolbar";
import { KpiCard } from "./KpiCard";

type DashboardViewProps = {
  dashboardKey:
    | "executive"
    | "internal-audit"
    | "concurrent-audit"
    | "edp-is"
    | "cyber-vapt"
    | "capa"
    | "branch-risk"
    | "compliance"
    | "audit-committee";
  eyebrow: string;
  title: string;
  description: string;
};

const chartColors = ["#0f766e", "#b45309", "#1d4ed8", "#be123c", "#7c3aed", "#0f172a"];

export function DashboardView({ dashboardKey, eyebrow, title, description }: DashboardViewProps) {
  const [filters, setFilters] = useState<DashboardFilters>({});

  const query = useQuery({
    queryKey: ["dashboard", dashboardKey, filters],
    queryFn: () => getDashboard(dashboardKey, filters)
  });

  const drilldownColumns = useMemo(() => {
    const firstRow = query.data?.branchDrilldown?.[0];
    if (!firstRow) {
      return [];
    }

    return Object.keys(firstRow).map((key) => ({
      key,
      header: key.replace(/([A-Z])/g, " $1").replace(/^./, (character) => character.toUpperCase())
    }));
  }, [query.data]);

  if (query.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow={eyebrow} title={title} description={description} />
        <div className="rounded-2xl border border-border bg-white p-8 text-sm text-slate-500 shadow-soft">
          Loading dashboard metrics...
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow={eyebrow} title={title} description={description} />
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-sm text-rose-700 shadow-soft">
          {query.error instanceof Error ? query.error.message : "Unable to load dashboard data."}
        </div>
      </div>
    );
  }

  const data = query.data;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />

      <FilterToolbar value={filters} onChange={setFilters} />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {data.kpis.map((kpi) => (
          <KpiCard key={kpi.key} label={kpi.label} value={kpi.value} format={kpi.format} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Trend" subtitle="Primary analytics timeline">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.trends.primary}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#0f172a" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Severity Distribution" subtitle="Open and tracked severity spread">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data.severityDistribution} dataKey="value" nameKey="label" outerRadius={100} label>
                {data.severityDistribution.map((entry, index) => (
                  <Cell key={`${entry.label}-${index}`} fill={chartColors[index % chartColors.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Ageing" subtitle="Backlog by ageing bucket">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.ageing}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#b45309" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Branch Heatmap Feed" subtitle="Heatmap-ready branch risk dataset">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.heatmap.slice(0, 10)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="branchName" hide />
              <YAxis />
              <Tooltip />
              <Bar dataKey="riskScore" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <DataTable
          title="Branch Drill-Down"
          rowKey={(row) => JSON.stringify(row)}
          data={data.branchDrilldown}
          columns={drilldownColumns}
          emptyMessage="No drill-down data is available for the selected filters."
        />

        <DataTable
          title="Reviewer Productivity"
          rowKey={(row) => String((row as DashboardPayload["reviewerProductivity"][number]).reviewerId)}
          data={data.reviewerProductivity}
          columns={[
            { key: "reviewerName", header: "Reviewer" },
            { key: "assigned", header: "Assigned" },
            { key: "completed", header: "Completed" },
            { key: "pending", header: "Pending" }
          ]}
          emptyMessage="No reviewer productivity data is available for the selected filters."
        />
      </section>
    </div>
  );
}
