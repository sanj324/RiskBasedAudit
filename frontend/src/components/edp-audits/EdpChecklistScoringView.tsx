import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { saveEdpChecklistResponses, type EdpAuditRecord } from "@/lib/edp-audits/api";

export function EdpChecklistScoringView({ audit }: { audit: EdpAuditRecord }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Record<string, { responseValue: string; complianceNarrative: string; scoreAwarded: string; evidenceReference: string }>>({});

  const responseMap = useMemo(
    () => new Map(audit.checklistResponses.map((item) => [item.checklistItemId, item])),
    [audit.checklistResponses]
  );

  const mutation = useMutation({
    mutationFn: () =>
      saveEdpChecklistResponses(
        audit.id,
        (audit.checklistMaster?.items ?? []).map((item) => ({
          checklistItemId: item.id,
          responseValue: draft[item.id]?.responseValue ?? responseMap.get(item.id)?.responseValue ?? "",
          complianceNarrative:
            draft[item.id]?.complianceNarrative ?? responseMap.get(item.id)?.complianceNarrative ?? "",
          scoreAwarded: Number(draft[item.id]?.scoreAwarded ?? responseMap.get(item.id)?.scoreAwarded ?? 0),
          evidenceReference:
            draft[item.id]?.evidenceReference ?? responseMap.get(item.id)?.evidenceReference ?? "",
          status: "COMPLETED"
        }))
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["edp-audit", audit.id] });
      await queryClient.invalidateQueries({ queryKey: ["edp-audits"] });
    }
  });

  const checklistItems = audit.checklistMaster?.items ?? [];

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Checklist Scoring</h2>
          <p className="mt-1 text-sm text-slate-500">Capture technical control testing outcomes and weighted scoring.</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Control Score</p>
          <p className="mt-1 text-3xl font-semibold text-slate-950">{audit.scorePercent.toFixed(2)}%</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {checklistItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-slate-500">
            No EDP / IS checklist version assigned.
          </div>
        ) : (
          checklistItems.map((item) => {
            const existing = responseMap.get(item.id);
            return (
              <article key={item.id} className="rounded-2xl border border-border bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  {item.itemCode} | {item.itemText}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.sectionName ?? "General"} | Weight {item.weight}
                </p>
                <div className="mt-4 grid gap-3 lg:grid-cols-[0.8fr_1fr_140px_0.9fr]">
                  <input
                    value={draft[item.id]?.responseValue ?? existing?.responseValue ?? ""}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [item.id]: { ...current[item.id], responseValue: event.target.value }
                      }))
                    }
                    placeholder="Result"
                    className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                  <textarea
                    value={draft[item.id]?.complianceNarrative ?? existing?.complianceNarrative ?? ""}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [item.id]: { ...current[item.id], complianceNarrative: event.target.value }
                      }))
                    }
                    placeholder="Testing narrative"
                    className="min-h-20 rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                  <input
                    type="number"
                    value={draft[item.id]?.scoreAwarded ?? String(existing?.scoreAwarded ?? 0)}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [item.id]: { ...current[item.id], scoreAwarded: event.target.value }
                      }))
                    }
                    placeholder="Score"
                    className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                  <input
                    value={draft[item.id]?.evidenceReference ?? existing?.evidenceReference ?? ""}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [item.id]: { ...current[item.id], evidenceReference: event.target.value }
                      }))
                    }
                    placeholder="Evidence ref"
                    className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  />
                </div>
              </article>
            );
          })
        )}
      </div>

      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending || checklistItems.length === 0}
        className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
      >
        {mutation.isPending ? "Saving..." : "Save Scoring"}
      </button>
    </section>
  );
}
