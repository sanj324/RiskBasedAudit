import { useEffect, useState } from "react";

import type { RepositoryDocument } from "@/lib/regulatory-repository/api";

type RepositoryFormProps = {
  initialValue?: Partial<RepositoryDocument>;
  category: "RBI_CIRCULAR" | "NABARD_CIRCULAR" | "INTERNAL_POLICY" | "SOP_DOCUMENT";
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (payload: Record<string, unknown>) => void;
};

type ClauseDraft = {
  clauseNo: string;
  clauseTitle: string;
  clauseText: string;
  applicability: string;
  complianceLinkage: string;
  displayOrder: number;
  activeFlag: boolean;
};

export function RepositoryForm({
  initialValue,
  category,
  submitLabel,
  isSubmitting = false,
  onSubmit
}: RepositoryFormProps) {
  const [documentCode, setDocumentCode] = useState(initialValue?.documentCode ?? "");
  const [title, setTitle] = useState(initialValue?.title ?? "");
  const [issuingAuthority, setIssuingAuthority] = useState(initialValue?.issuingAuthority ?? "");
  const [applicability, setApplicability] = useState(initialValue?.applicability ?? "");
  const [complianceLinkage, setComplianceLinkage] = useState(initialValue?.complianceLinkage ?? "");
  const [description, setDescription] = useState(initialValue?.description ?? "");
  const [effectiveFrom, setEffectiveFrom] = useState(initialValue?.effectiveFrom?.slice(0, 10) ?? "");
  const [clauses, setClauses] = useState<ClauseDraft[]>(
    initialValue?.clauses?.length
      ? initialValue.clauses.map((item) => ({
          clauseNo: item.clauseNo,
          clauseTitle: item.clauseTitle ?? "",
          clauseText: item.clauseText,
          applicability: item.applicability ?? "",
          complianceLinkage: item.complianceLinkage ?? "",
          displayOrder: item.displayOrder,
          activeFlag: item.activeFlag
        }))
      : [
          {
            clauseNo: "1",
            clauseTitle: "",
            clauseText: "",
            applicability: "",
            complianceLinkage: "",
            displayOrder: 1,
            activeFlag: true
          }
        ]
  );

  useEffect(() => {
    if (!initialValue) {
      return;
    }

    setDocumentCode(initialValue.documentCode ?? "");
    setTitle(initialValue.title ?? "");
    setIssuingAuthority(initialValue.issuingAuthority ?? "");
    setApplicability(initialValue.applicability ?? "");
    setComplianceLinkage(initialValue.complianceLinkage ?? "");
    setDescription(initialValue.description ?? "");
    setEffectiveFrom(initialValue.effectiveFrom?.slice(0, 10) ?? "");
  }, [initialValue]);

  function updateClause(index: number, key: keyof ClauseDraft, value: string | number | boolean) {
    setClauses((current) =>
      current.map((clause, clauseIndex) => (clauseIndex === index ? { ...clause, [key]: value } : clause))
    );
  }

  function addClause() {
    setClauses((current) => [
      ...current,
      {
        clauseNo: String(current.length + 1),
        clauseTitle: "",
        clauseText: "",
        applicability: "",
        complianceLinkage: "",
        displayOrder: current.length + 1,
        activeFlag: true
      }
    ]);
  }

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <input value={documentCode} onChange={(e) => setDocumentCode(e.target.value)} placeholder="Document code" className={inputClassName} />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className={inputClassName} />
        <input value={issuingAuthority} onChange={(e) => setIssuingAuthority(e.target.value)} placeholder="Issuing authority" className={inputClassName} />
        <input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} className={inputClassName} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <textarea value={applicability} onChange={(e) => setApplicability(e.target.value)} placeholder="Applicability" className={textareaClassName} />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className={textareaClassName} />
      </div>

      <input value={complianceLinkage} onChange={(e) => setComplianceLinkage(e.target.value)} placeholder="Compliance linkage" className={`${inputClassName} mt-4`} />

      <div className="mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-950">Clauses</h3>
          <button type="button" onClick={addClause} className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-slate-700">
            Add Clause
          </button>
        </div>
        {clauses.map((clause, index) => (
          <div key={`${clause.clauseNo}-${index}`} className="rounded-2xl border border-border bg-slate-50 p-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <input value={clause.clauseNo} onChange={(e) => updateClause(index, "clauseNo", e.target.value)} placeholder="Clause no" className={inputClassName} />
              <input value={clause.clauseTitle} onChange={(e) => updateClause(index, "clauseTitle", e.target.value)} placeholder="Clause title" className={inputClassName} />
              <input value={clause.applicability} onChange={(e) => updateClause(index, "applicability", e.target.value)} placeholder="Applicability" className={inputClassName} />
              <input value={clause.complianceLinkage} onChange={(e) => updateClause(index, "complianceLinkage", e.target.value)} placeholder="Compliance linkage" className={inputClassName} />
            </div>
            <textarea value={clause.clauseText} onChange={(e) => updateClause(index, "clauseText", e.target.value)} placeholder="Clause text" className={`${textareaClassName} mt-4`} />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() =>
          onSubmit({
            documentCode,
            title,
            category,
            issuingAuthority: issuingAuthority || null,
            applicability,
            complianceLinkage: complianceLinkage || null,
            description: description || null,
            effectiveFrom: effectiveFrom ? new Date(effectiveFrom).toISOString() : null,
            clauses: clauses.map((clause, index) => ({
              ...clause,
              clauseTitle: clause.clauseTitle || null,
              applicability: clause.applicability || null,
              complianceLinkage: clause.complianceLinkage || null,
              displayOrder: index + 1,
              activeFlag: true
            }))
          })
        }
        disabled={isSubmitting || !documentCode || !title || !applicability || clauses.some((clause) => !clause.clauseNo || !clause.clauseText)}
        className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
      >
        {isSubmitting ? "Saving..." : submitLabel}
      </button>
    </section>
  );
}

const inputClassName =
  "h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
const textareaClassName =
  "min-h-[120px] w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
