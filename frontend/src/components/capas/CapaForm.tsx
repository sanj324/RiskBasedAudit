import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getObservations } from "@/lib/observations/api";

type CapaFormProps = {
  initialValue?: {
    observationId?: string;
    actionPlan?: string;
    actionOwnerUserId?: string;
    targetDate?: string;
  };
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (payload: Record<string, unknown>) => void;
};

export function CapaForm({ initialValue, submitLabel, isSubmitting = false, onSubmit }: CapaFormProps) {
  const [observationId, setObservationId] = useState(initialValue?.observationId ?? "");
  const [actionPlan, setActionPlan] = useState(initialValue?.actionPlan ?? "");
  const [actionOwnerUserId, setActionOwnerUserId] = useState(initialValue?.actionOwnerUserId ?? "");
  const [targetDate, setTargetDate] = useState(initialValue?.targetDate ?? "");

  useEffect(() => {
    setObservationId(initialValue?.observationId ?? "");
    setActionPlan(initialValue?.actionPlan ?? "");
    setActionOwnerUserId(initialValue?.actionOwnerUserId ?? "");
    setTargetDate(initialValue?.targetDate ?? "");
  }, [initialValue]);

  const observationsQuery = useQuery({
    queryKey: ["capa-form-observations"],
    queryFn: () => getObservations({ page: 1, pageSize: 100 })
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Observation</span>
          <select value={observationId} onChange={(e) => setObservationId(e.target.value)} className={inputClassName}>
            <option value="">Select observation</option>
            {(observationsQuery.data?.data ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.observationNo} | {item.title}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Action Owner User Id</span>
          <input value={actionOwnerUserId} onChange={(e) => setActionOwnerUserId(e.target.value)} className={inputClassName} />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Target Date</span>
          <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClassName} />
        </label>
      </div>
      <label className="mt-4 block space-y-2">
        <span className="text-sm font-medium text-slate-700">Action Plan</span>
        <textarea value={actionPlan} onChange={(e) => setActionPlan(e.target.value)} className={textareaClassName} />
      </label>
      <button
        type="button"
        disabled={isSubmitting || !observationId || !actionOwnerUserId || !targetDate || !actionPlan.trim()}
        onClick={() => onSubmit({ observationId, actionOwnerUserId, targetDate, actionPlan })}
        className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
      >
        {isSubmitting ? "Saving..." : submitLabel}
      </button>
    </section>
  );
}

const inputClassName =
  "h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
const textareaClassName =
  "min-h-[140px] w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
