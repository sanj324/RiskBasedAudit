import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  saveInternalAuditChecklistResponses,
  type ChecklistItemRecord,
  type ChecklistResponseRecord,
  type InternalAuditRecord
} from "@/lib/internal-audits/api";

type ChecklistResponseSectionProps = {
  audit: InternalAuditRecord;
};

export function ChecklistResponseSection({ audit }: ChecklistResponseSectionProps) {
  const queryClient = useQueryClient();
  const [draftValues, setDraftValues] = useState<Record<string, { responseValue: string; complianceNarrative: string; scoreAwarded: string }>>({});

  const mutation = useMutation({
    mutationFn: async () => {
      const responses = checklistItems.map((item) => {
        const existing = responseMap.get(item.id);
        const draft = draftValues[item.id];

        return {
          checklistItemId: item.id,
          responseValue: draft?.responseValue ?? existing?.responseValue ?? "",
          complianceNarrative: draft?.complianceNarrative ?? existing?.complianceNarrative ?? "",
          scoreAwarded: Number(draft?.scoreAwarded ?? existing?.scoreAwarded ?? 0),
          status: "COMPLETED",
          reviewerRemarks: existing?.reviewerRemarks ?? null
        };
      });

      return saveInternalAuditChecklistResponses(audit.id, responses);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
    }
  });

  const checklistItems = audit.checklistMaster?.items ?? [];
  const responseMap = useMemo(
    () => new Map<string, ChecklistResponseRecord>(audit.checklistResponses.map((response) => [response.checklistItemId, response])),
    [audit.checklistResponses]
  );

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Checklist Responses</h2>
          <p className="mt-1 text-sm text-slate-500">Capture checklist compliance, score, and field evidence narratives.</p>
        </div>
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || checklistItems.length === 0}
          className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
        >
          {mutation.isPending ? "Saving..." : "Save Responses"}
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {checklistItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-slate-500">
            No checklist version is assigned to this audit.
          </div>
        ) : (
          checklistItems.map((item) => (
            <ChecklistItemCard
              key={item.id}
              item={item}
              existing={responseMap.get(item.id)}
              value={draftValues[item.id]}
              onChange={(partial) =>
                setDraftValues((current) => ({
                  ...current,
                  [item.id]: {
                    responseValue: current[item.id]?.responseValue ?? responseMap.get(item.id)?.responseValue ?? "",
                    complianceNarrative:
                      current[item.id]?.complianceNarrative ??
                      responseMap.get(item.id)?.complianceNarrative ??
                      "",
                    scoreAwarded: String(
                      current[item.id]?.scoreAwarded ?? responseMap.get(item.id)?.scoreAwarded ?? "0"
                    ),
                    ...partial
                  }
                }))
              }
            />
          ))
        )}
      </div>
    </section>
  );
}

function ChecklistItemCard({
  item,
  existing,
  value,
  onChange
}: {
  item: ChecklistItemRecord;
  existing?: ChecklistResponseRecord;
  value?: { responseValue: string; complianceNarrative: string; scoreAwarded: string };
  onChange: (value: Partial<{ responseValue: string; complianceNarrative: string; scoreAwarded: string }>) => void;
}) {
  return (
    <article className="rounded-2xl border border-border bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {item.itemCode} | {item.itemText}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {item.sectionName ?? "General"} | Weight {item.weight} | {item.responseType.replace(/_/g, " ")}
          </p>
        </div>
        <p className="text-xs text-slate-500">
          {item.mandatoryFlag ? "Mandatory" : "Optional"} | {item.evidenceRequired ? "Evidence Required" : "Evidence Optional"}
        </p>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[0.9fr_1.2fr_140px]">
        <input
          value={value?.responseValue ?? existing?.responseValue ?? ""}
          onChange={(event) => onChange({ responseValue: event.target.value })}
          placeholder="Response value"
          className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <textarea
          value={value?.complianceNarrative ?? existing?.complianceNarrative ?? ""}
          onChange={(event) => onChange({ complianceNarrative: event.target.value })}
          placeholder="Compliance / testing narrative"
          className="min-h-20 rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <input
          type="number"
          value={value?.scoreAwarded ?? String(existing?.scoreAwarded ?? 0)}
          onChange={(event) => onChange({ scoreAwarded: event.target.value })}
          placeholder="Score"
          className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
      </div>
    </article>
  );
}
