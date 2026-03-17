import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import { getBranches } from "@/lib/branch/api";
import { getEdpAudits } from "@/lib/edp-audits/api";
import { getInternalAudits } from "@/lib/internal-audits/api";

type ObservationFormValues = {
  title: string;
  description: string;
  observation: string;
  criteria: string;
  condition: string;
  cause: string;
  effectRiskImplication: string;
  recommendation: string;
  severity: string;
  department: string;
  ownerUserId: string;
  dueDate: string;
  linkedBranchId: string;
  internalAuditExecutionId: string;
  edpAuditExecutionId: string;
  linkedChecklistItemId: string;
  linkedRegulatoryReferences: string;
  linkedPolicyReferences: string;
  linkedEvidenceReferences: string;
  repeatFindingFlag: boolean;
  residualRisk: string;
};

type ObservationFormProps = {
  initialValue?: Partial<ObservationFormValues>;
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (payload: Record<string, unknown>) => void;
};

const defaultValue: ObservationFormValues = {
  title: "",
  description: "",
  observation: "",
  criteria: "",
  condition: "",
  cause: "",
  effectRiskImplication: "",
  recommendation: "",
  severity: "MEDIUM",
  department: "",
  ownerUserId: "",
  dueDate: "",
  linkedBranchId: "",
  internalAuditExecutionId: "",
  edpAuditExecutionId: "",
  linkedChecklistItemId: "",
  linkedRegulatoryReferences: "",
  linkedPolicyReferences: "",
  linkedEvidenceReferences: "",
  repeatFindingFlag: false,
  residualRisk: "MEDIUM"
};

export function ObservationForm({
  initialValue,
  submitLabel,
  isSubmitting = false,
  onSubmit
}: ObservationFormProps) {
  const [value, setValue] = useState<ObservationFormValues>({ ...defaultValue, ...initialValue });

  useEffect(() => {
    setValue({ ...defaultValue, ...initialValue });
  }, [initialValue]);

  const branchesQuery = useQuery({
    queryKey: ["observation-form-branches"],
    queryFn: () => getBranches({ page: 1, pageSize: 100 })
  });
  const internalAuditsQuery = useQuery({
    queryKey: ["observation-form-internal-audits"],
    queryFn: () => getInternalAudits({ page: 1, pageSize: 100 })
  });
  const edpAuditsQuery = useQuery({
    queryKey: ["observation-form-edp-audits"],
    queryFn: () => getEdpAudits({ page: 1, pageSize: 100 })
  });

  const branches = branchesQuery.data?.data ?? [];
  const internalAudits = internalAuditsQuery.data?.data ?? [];
  const edpAudits = edpAuditsQuery.data?.data ?? [];

  function updateField<K extends keyof ObservationFormValues>(key: K, fieldValue: ObservationFormValues[K]) {
    setValue((current) => ({ ...current, [key]: fieldValue }));
  }

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Title">
          <input value={value.title} onChange={(e) => updateField("title", e.target.value)} className={inputClassName} />
        </Field>
        <Field label="Severity">
          <select value={value.severity} onChange={(e) => updateField("severity", e.target.value)} className={inputClassName}>
            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Department">
          <input value={value.department} onChange={(e) => updateField("department", e.target.value)} className={inputClassName} />
        </Field>
        <Field label="Due Date">
          <input type="date" value={value.dueDate} onChange={(e) => updateField("dueDate", e.target.value)} className={inputClassName} />
        </Field>
        <Field label="Linked Branch">
          <select value={value.linkedBranchId} onChange={(e) => updateField("linkedBranchId", e.target.value)} className={inputClassName}>
            <option value="">Select branch</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.branchCode} | {branch.branchName}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Owner User Id">
          <input value={value.ownerUserId} onChange={(e) => updateField("ownerUserId", e.target.value)} className={inputClassName} />
        </Field>
        <Field label="Internal Audit Link">
          <select
            value={value.internalAuditExecutionId}
            onChange={(e) => {
              updateField("internalAuditExecutionId", e.target.value);
              if (e.target.value) {
                updateField("edpAuditExecutionId", "");
              }
            }}
            className={inputClassName}
          >
            <option value="">None</option>
            {internalAudits.map((audit) => (
              <option key={audit.id} value={audit.id}>
                {audit.auditNo} | {audit.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="EDP Audit Link">
          <select
            value={value.edpAuditExecutionId}
            onChange={(e) => {
              updateField("edpAuditExecutionId", e.target.value);
              if (e.target.value) {
                updateField("internalAuditExecutionId", "");
              }
            }}
            className={inputClassName}
          >
            <option value="">None</option>
            {edpAudits.map((audit) => (
              <option key={audit.id} value={audit.id}>
                {audit.auditNo} | {audit.title}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Field label="Description">
          <textarea value={value.description} onChange={(e) => updateField("description", e.target.value)} className={textareaClassName} />
        </Field>
        <Field label="Observation">
          <textarea value={value.observation} onChange={(e) => updateField("observation", e.target.value)} className={textareaClassName} />
        </Field>
        <Field label="Criteria">
          <textarea value={value.criteria} onChange={(e) => updateField("criteria", e.target.value)} className={textareaClassName} />
        </Field>
        <Field label="Condition">
          <textarea value={value.condition} onChange={(e) => updateField("condition", e.target.value)} className={textareaClassName} />
        </Field>
        <Field label="Cause">
          <textarea value={value.cause} onChange={(e) => updateField("cause", e.target.value)} className={textareaClassName} />
        </Field>
        <Field label="Effect / Risk Implication">
          <textarea value={value.effectRiskImplication} onChange={(e) => updateField("effectRiskImplication", e.target.value)} className={textareaClassName} />
        </Field>
        <Field label="Recommendation">
          <textarea value={value.recommendation} onChange={(e) => updateField("recommendation", e.target.value)} className={textareaClassName} />
        </Field>
        <Field label="Checklist Item Id">
          <input value={value.linkedChecklistItemId} onChange={(e) => updateField("linkedChecklistItemId", e.target.value)} className={inputClassName} />
        </Field>
        <Field label="Regulatory References">
          <input value={value.linkedRegulatoryReferences} onChange={(e) => updateField("linkedRegulatoryReferences", e.target.value)} placeholder="Comma separated" className={inputClassName} />
        </Field>
        <Field label="Policy References">
          <input value={value.linkedPolicyReferences} onChange={(e) => updateField("linkedPolicyReferences", e.target.value)} placeholder="Comma separated" className={inputClassName} />
        </Field>
        <Field label="Evidence References">
          <input value={value.linkedEvidenceReferences} onChange={(e) => updateField("linkedEvidenceReferences", e.target.value)} placeholder="Comma separated" className={inputClassName} />
        </Field>
        <Field label="Residual Risk">
          <select value={value.residualRisk} onChange={(e) => updateField("residualRisk", e.target.value)} className={inputClassName}>
            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <label className="mt-4 flex items-center gap-3 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={value.repeatFindingFlag}
          onChange={(e) => updateField("repeatFindingFlag", e.target.checked)}
          className="h-4 w-4 rounded border-border"
        />
        Repeat finding
      </label>

      <button
        type="button"
        disabled={isSubmitting || !value.title || !value.observation || !value.linkedBranchId || !value.ownerUserId || !value.dueDate}
        onClick={() =>
          onSubmit({
            ...value,
            internalAuditExecutionId: value.internalAuditExecutionId || null,
            edpAuditExecutionId: value.edpAuditExecutionId || null,
            linkedChecklistItemId: value.linkedChecklistItemId || null,
            linkedRegulatoryReferences: splitCsv(value.linkedRegulatoryReferences),
            linkedPolicyReferences: splitCsv(value.linkedPolicyReferences),
            linkedEvidenceReferences: splitCsv(value.linkedEvidenceReferences),
            cause: value.cause || null,
            residualRisk: value.residualRisk || null
          })
        }
        className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
      >
        {isSubmitting ? "Saving..." : submitLabel}
      </button>
    </section>
  );
}

function splitCsv(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="space-y-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

const inputClassName =
  "h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
const textareaClassName =
  "min-h-[120px] w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
