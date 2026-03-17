import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { closeCapa, submitCapaClosure, type CapaRecord, validateCapaClosure } from "@/lib/capas/api";

export function CapaClosureValidationSection({ capa }: { capa: CapaRecord }) {
  const queryClient = useQueryClient();
  const [closureRemarks, setClosureRemarks] = useState("");
  const [residualRiskAccepted, setResidualRiskAccepted] = useState(false);
  const [residualRiskRemarks, setResidualRiskRemarks] = useState("");
  const [validationRemarks, setValidationRemarks] = useState("");

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["capa", capa.id] });
    await queryClient.invalidateQueries({ queryKey: ["capas"] });
    await queryClient.invalidateQueries({ queryKey: ["capa-dashboard"] });
  };

  const submitMutation = useMutation({
    mutationFn: () => submitCapaClosure(capa.id, { remarks: closureRemarks, residualRiskAccepted, residualRiskRemarks }),
    onSuccess: refresh
  });

  const validateMutation = useMutation({
    mutationFn: () => validateCapaClosure(capa.id, validationRemarks),
    onSuccess: refresh
  });

  const closeMutation = useMutation({
    mutationFn: () => closeCapa(capa.id, window.prompt("Closure remarks") || undefined),
    onSuccess: refresh
  });

  return (
    <section className="grid gap-6 xl:grid-cols-2">
      <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-slate-950">Closure Submission</h2>
        <textarea value={closureRemarks} onChange={(e) => setClosureRemarks(e.target.value)} className={textareaClassName} placeholder="Closure remarks" />
        <label className="mt-4 flex items-center gap-3 text-sm text-slate-700">
          <input type="checkbox" checked={residualRiskAccepted} onChange={(e) => setResidualRiskAccepted(e.target.checked)} />
          Residual risk accepted
        </label>
        <input value={residualRiskRemarks} onChange={(e) => setResidualRiskRemarks(e.target.value)} className={`${inputClassName} mt-4`} placeholder="Residual risk remarks" />
        <button type="button" onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending || capa.completionPercent < 100} className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70">
          {submitMutation.isPending ? "Submitting..." : "Submit Closure"}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-slate-950">Audit Validation</h2>
        <textarea value={validationRemarks} onChange={(e) => setValidationRemarks(e.target.value)} className={textareaClassName} placeholder="Audit validation remarks" />
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={() => validateMutation.mutate()} disabled={validateMutation.isPending || !validationRemarks.trim()} className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700 disabled:opacity-70">
            {validateMutation.isPending ? "Validating..." : "Validate"}
          </button>
          <button type="button" onClick={() => closeMutation.mutate()} disabled={closeMutation.isPending || !capa.auditValidatedAt} className="inline-flex h-11 items-center justify-center rounded-xl border border-emerald-200 px-5 font-medium text-emerald-700 disabled:opacity-70">
            {closeMutation.isPending ? "Closing..." : "Close CAPA"}
          </button>
        </div>
      </div>
    </section>
  );
}

const inputClassName =
  "h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
const textareaClassName =
  "min-h-[140px] w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
