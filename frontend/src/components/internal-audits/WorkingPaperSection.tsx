import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addInternalAuditWorkingPaper, type InternalAuditRecord } from "@/lib/internal-audits/api";
import { formatDate } from "@/lib/utils";

type WorkingPaperSectionProps = {
  audit: InternalAuditRecord;
};

export function WorkingPaperSection({ audit }: WorkingPaperSectionProps) {
  const queryClient = useQueryClient();
  const [noteTitle, setNoteTitle] = useState("");
  const [noteText, setNoteText] = useState("");
  const [classification, setClassification] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      addInternalAuditWorkingPaper(audit.id, {
        noteTitle,
        noteText,
        classification: classification || null
      }),
    onSuccess: async () => {
      setNoteTitle("");
      setNoteText("");
      setClassification("");
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Working Papers</h2>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-3">
          <input
            value={noteTitle}
            onChange={(event) => setNoteTitle(event.target.value)}
            placeholder="Working paper title"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <textarea
            value={noteText}
            onChange={(event) => setNoteText(event.target.value)}
            placeholder="Record fieldwork note, control test note, or evidence summary"
            className="min-h-32 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <input
            value={classification}
            onChange={(event) => setClassification(event.target.value)}
            placeholder="Classification"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !noteTitle || !noteText}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
          >
            {mutation.isPending ? "Saving..." : "Add Working Paper"}
          </button>
        </div>

        <div className="space-y-3">
          {audit.workingPapers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-slate-500">
              No working papers recorded yet.
            </div>
          ) : (
            audit.workingPapers.map((item) => (
              <article key={item.id} className="rounded-2xl border border-border bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-medium text-slate-900">{item.noteTitle}</h3>
                  <span className="text-xs text-slate-500">{formatDate(item.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{item.noteText}</p>
                <p className="mt-2 text-xs text-slate-500">
                  {item.classification ?? "General"} | {item.authoredBy?.fullName ?? "Unknown"}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
