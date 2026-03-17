import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addInternalAuditReviewerNote, type InternalAuditRecord } from "@/lib/internal-audits/api";
import { formatDate } from "@/lib/utils";

export function ReviewerNoteSection({ audit }: { audit: InternalAuditRecord }) {
  const queryClient = useQueryClient();
  const [noteText, setNoteText] = useState("");
  const [noteCategory, setNoteCategory] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      addInternalAuditReviewerNote(audit.id, {
        noteText,
        noteCategory: noteCategory || null
      }),
    onSuccess: async () => {
      setNoteText("");
      setNoteCategory("");
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Reviewer Notes</h2>
      <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1fr]">
        <div className="space-y-3">
          <input
            value={noteCategory}
            onChange={(event) => setNoteCategory(event.target.value)}
            placeholder="Note category"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <textarea
            value={noteText}
            onChange={(event) => setNoteText(event.target.value)}
            placeholder="Reviewer observation, clarification, or sign-off note"
            className="min-h-28 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !noteText}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
          >
            {mutation.isPending ? "Saving..." : "Add Reviewer Note"}
          </button>
        </div>

        <div className="space-y-3">
          {audit.reviewerNotes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-slate-500">
              No reviewer remarks recorded yet.
            </div>
          ) : (
            audit.reviewerNotes.map((note) => (
              <article key={note.id} className="rounded-2xl border border-border bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">{note.noteCategory ?? "General Note"}</p>
                  <span className="text-xs text-slate-500">{formatDate(note.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{note.noteText}</p>
                <p className="mt-2 text-xs text-slate-500">{note.createdBy?.fullName ?? "Reviewer"}</p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
