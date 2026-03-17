import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { createRiskAssessment, getRiskAssessments } from "@/lib/planning/api";

const initialRiskForm = {
  branchId: "",
  auditableUnitId: "",
  assessmentYear: new Date().getUTCFullYear(),
  branchSizeScore: 0,
  businessVolumeScore: 0,
  fraudHistoryScore: 0,
  npaTrendScore: 0,
  previousAuditSeverityScore: 0,
  cyberIncidentScore: 0,
  concurrentIrregularityScore: 0,
  staffShortageScore: 0,
  cashOperationRiskScore: 0,
  remarks: ""
};

export function RiskScoringPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(initialRiskForm);

  const assessmentQuery = useQuery({
    queryKey: ["risk-assessments"],
    queryFn: () => getRiskAssessments(form.assessmentYear)
  });

  const createMutation = useMutation({
    mutationFn: createRiskAssessment,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["risk-assessments"] });
    }
  });

  const scoreFields = [
    ["branchSizeScore", "Branch Size"],
    ["businessVolumeScore", "Business Volume"],
    ["fraudHistoryScore", "Fraud History"],
    ["npaTrendScore", "NPA Trend"],
    ["previousAuditSeverityScore", "Previous Audit Severity"],
    ["cyberIncidentScore", "Cyber Incidents"],
    ["concurrentIrregularityScore", "Concurrent Irregularities"],
    ["staffShortageScore", "Staff Shortages"],
    ["cashOperationRiskScore", "Cash Operation Risk"]
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Risk Engine"
        title="Branch Risk Scoring"
        description="Capture weighted branch and auditable-unit risk factors to drive frequency, thematic prioritization, surprise audit selection, and annual plan generation."
      />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <InputField label="Branch ID" value={form.branchId} onChange={(value) => setForm((current) => ({ ...current, branchId: value }))} />
          <InputField label="Auditable Unit ID" value={form.auditableUnitId} onChange={(value) => setForm((current) => ({ ...current, auditableUnitId: value }))} />
          <InputField label="Assessment Year" type="number" value={String(form.assessmentYear)} onChange={(value) => setForm((current) => ({ ...current, assessmentYear: Number(value) }))} />
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {scoreFields.map(([field, label]) => (
            <InputField
              key={field}
              label={label}
              type="number"
              value={String(form[field])}
              onChange={(value) => setForm((current) => ({ ...current, [field]: Number(value) }))}
            />
          ))}
        </div>

        <div className="mt-5 space-y-2">
          <label className="text-sm font-medium text-slate-700">Remarks</label>
          <textarea
            value={form.remarks}
            onChange={(event) => setForm((current) => ({ ...current, remarks: event.target.value }))}
            className="min-h-24 w-full rounded-xl border border-border px-3 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => createMutation.mutate(form)}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
          >
            {createMutation.isPending ? "Calculating..." : "Save Risk Assessment"}
          </button>
        </div>
      </section>

      <DataTable
        title="Risk Assessment Register"
        rowKey={(row) => String(row.id)}
        data={(assessmentQuery.data?.data as Array<Record<string, unknown>>) ?? []}
        isLoading={assessmentQuery.isLoading}
        error={assessmentQuery.error instanceof Error ? assessmentQuery.error.message : null}
        columns={[
          { key: "assessmentYear", header: "Year" },
          { key: "branch", header: "Branch", render: (row) => (row.branch as { branchCode?: string })?.branchCode ?? "-" },
          { key: "auditableUnit", header: "Auditable Unit", render: (row) => (row.auditableUnit as { code?: string })?.code ?? "-" },
          { key: "weightedRiskScore", header: "Weighted Score", render: (row) => Number(row.weightedRiskScore ?? 0).toFixed(2) },
          { key: "recommendedFrequency", header: "Recommended Frequency", render: (row) => <StatusBadge label={String(row.recommendedFrequency ?? "-")} variant="info" /> },
          { key: "assessedBy", header: "Assessed By", render: (row) => (row.assessedBy as { fullName?: string })?.fullName ?? "-" }
        ]}
      />
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = "text"
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
      />
    </div>
  );
}
