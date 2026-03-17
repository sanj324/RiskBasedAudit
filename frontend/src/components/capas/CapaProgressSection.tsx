import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addCapaProgress, type CapaRecord } from "@/lib/capas/api";

export function CapaProgressSection({ capa }: { capa: CapaRecord }) {
  const queryClient = useQueryClient();
  const [progressNote, setProgressNote] = useState("");
  const [completionPercent, setCompletionPercent] = useState(String(capa.completionPercent ?? 0));
  const [evidenceReferences, setEvidenceReferences] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      addCapaProgress(capa.id, {
        progressNote,
        completionPercent: Number(completionPercent),
        evidenceReferences: evidenceReferences.split(",").map((item) => item.trim()).filter(Boolean)
      }),
    onSuccess: async () => {
      setProgressNote("");
      setEvidenceReferences("");
      await queryClient.invalidateQueries({ queryKey: ["capa", capa.id] });
      await queryClient.invalidateQueries({ queryKey: ["capas"] });
      await queryClient.invalidateQueries({ queryKey: ["capa-dashboard"] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Progress Updates</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <textarea value={progressNote} onChange={(e) => setProgressNote(e.target.value)} className={textareaClassName} placeholder="Progress note" />
        <div className="space-y-4">
          <input value={completionPercent} onChange={(e) => setCompletionPercent(e.target.value)} className={inputClassName} placeholder="% completion" />
          <input value={evidenceReferences} onChange={(e) => setEvidenceReferences(e.target.value)} className={inputClassName} placeholder="Evidence refs, comma separated" />
          <button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending || !progressNote.trim()} className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70">
            {mutation.isPending ? "Saving..." : "Add Progress"}
          </button>
        </div>
      </div>
      <div className="mt-6 space-y-3">
        {(capa.progressUpdates ?? []).map((item) => (
          <div key={item.id} className="rounded-xl border border-border bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-medium">{item.progressNote}</p>
            <p className="mt-1">{item.completionPercent}% complete</p>
            <p className="mt-1">{item.evidenceReferences.join(", ") || "No evidence refs"}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const inputClassName =
  "h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
const textareaClassName =
  "min-h-[140px] w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
