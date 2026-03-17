import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { createAuditableUnit, getAuditUniverse } from "@/lib/planning/api";
import { useAuthStore } from "@/store/authStore";

export function AuditUniversePage() {
  const queryClient = useQueryClient();
  const canCreate = useAuthStore((state) => state.hasPermission("audit.plan.create"));
  const [search, setSearch] = useState("");
  const [classification, setClassification] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    organizationId: "",
    branchId: "",
    code: "",
    name: "",
    classification: "BRANCH",
    auditableEntityType: "",
    productLine: "",
    processArea: "",
    thematicArea: "",
    frequencyModel: "ANNUAL",
    reviewerUserId: "",
    manpowerDays: 5,
    isThematicEligible: false,
    isSurpriseEligible: false,
    concurrentIrregularityScore: 0,
    cyberExposureScore: 0,
    status: "ACTIVE"
  });

  const universeQuery = useQuery({
    queryKey: ["audit-universe", search, classification],
    queryFn: () =>
      getAuditUniverse({
        page: 1,
        pageSize: 20,
        search: search || undefined,
        classification: classification || undefined
      })
  });

  const createMutation = useMutation({
    mutationFn: createAuditableUnit,
    onSuccess: async () => {
      setShowForm(false);
      await queryClient.invalidateQueries({ queryKey: ["audit-universe"] });
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit Planning"
        title="Audit Universe"
        description="Manage auditable units, classification, frequency models, thematic coverage, surprise audit eligibility, and manpower baseline."
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={() => setShowForm((current) => !current)}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
            >
              {showForm ? "Hide Form" : "Add Auditable Unit"}
            </button>
          ) : null
        }
      />

      <section className="grid gap-4 rounded-2xl border border-border bg-white p-5 shadow-soft lg:grid-cols-[1fr_260px]">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Search Universe</label>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search code, name, thematic area, entity type"
            className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Classification</label>
          <select
            value={classification}
            onChange={(event) => setClassification(event.target.value)}
            className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          >
            <option value="">All classifications</option>
            {["BRANCH", "PROCESS", "PRODUCT", "TECHNOLOGY", "THEMATIC"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </section>

      {showForm ? (
        <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              ["organizationId", "Organization ID"],
              ["branchId", "Branch ID"],
              ["code", "Code"],
              ["name", "Name"],
              ["auditableEntityType", "Entity Type"],
              ["productLine", "Product Line"],
              ["processArea", "Process Area"],
              ["thematicArea", "Thematic Area"],
              ["reviewerUserId", "Reviewer User ID"]
            ].map(([key, label]) => (
              <div key={key} className="space-y-2">
                <label className="text-sm font-medium text-slate-700">{label}</label>
                <input
                  value={String(form[key as keyof typeof form] ?? "")}
                  onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
                  className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
            ))}
            <SelectField
              label="Classification"
              value={form.classification}
              options={["BRANCH", "PROCESS", "PRODUCT", "TECHNOLOGY", "THEMATIC"]}
              onChange={(value) => setForm((current) => ({ ...current, classification: value }))}
            />
            <SelectField
              label="Frequency Model"
              value={form.frequencyModel}
              options={["MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "BIENNIAL", "EVENT_DRIVEN"]}
              onChange={(value) => setForm((current) => ({ ...current, frequencyModel: value }))}
            />
            <SelectField
              label="Status"
              value={form.status}
              options={["ACTIVE", "INACTIVE"]}
              onChange={(value) => setForm((current) => ({ ...current, status: value }))}
            />
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Manpower Days</label>
              <input
                type="number"
                value={form.manpowerDays}
                onChange={(event) => setForm((current) => ({ ...current, manpowerDays: Number(event.target.value) }))}
                className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isThematicEligible}
                onChange={(event) => setForm((current) => ({ ...current, isThematicEligible: event.target.checked }))}
              />
              Thematic eligible
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isSurpriseEligible}
                onChange={(event) => setForm((current) => ({ ...current, isSurpriseEligible: event.target.checked }))}
              />
              Surprise eligible
            </label>
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => createMutation.mutate(form)}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
            >
              {createMutation.isPending ? "Saving..." : "Create Auditable Unit"}
            </button>
          </div>
        </section>
      ) : null}

      <DataTable
        title="Universe Register"
        rowKey={(row) => row.id}
        data={universeQuery.data?.data ?? []}
        isLoading={universeQuery.isLoading}
        error={universeQuery.error instanceof Error ? universeQuery.error.message : null}
        emptyMessage="No auditable units are available for the selected criteria."
        columns={[
          { key: "code", header: "Code" },
          { key: "name", header: "Unit Name" },
          { key: "classification", header: "Classification" },
          { key: "auditableEntityType", header: "Entity Type" },
          {
            key: "frequencyModel",
            header: "Frequency",
            render: (row) => <StatusBadge label={row.frequencyModel} variant="info" />
          },
          {
            key: "riskScore",
            header: "Latest Risk",
            render: (row) => row.riskAssessments?.[0]?.weightedRiskScore?.toFixed(2) ?? "-"
          },
          { key: "manpowerDays", header: "Manpower" }
        ]}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}
