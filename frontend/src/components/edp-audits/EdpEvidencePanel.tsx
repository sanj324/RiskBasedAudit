import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addEdpEvidence, type EdpAuditRecord } from "@/lib/edp-audits/api";
import { formatDate } from "@/lib/utils";

export function EdpEvidencePanel({ audit }: { audit: EdpAuditRecord }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [evidenceType, setEvidenceType] = useState("");
  const [fileReference, setFileReference] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      addEdpEvidence(audit.id, {
        title,
        evidenceType,
        fileReference
      }),
    onSuccess: async () => {
      setTitle("");
      setEvidenceType("");
      setFileReference("");
      await queryClient.invalidateQueries({ queryKey: ["edp-audit", audit.id] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Evidence Panel</h2>
      <div className="mt-5 grid gap-4 xl:grid-cols-[0.9fr_1fr]">
        <div className="space-y-3">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Evidence title"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <input
            value={evidenceType}
            onChange={(event) => setEvidenceType(event.target.value)}
            placeholder="Evidence type"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <input
            value={fileReference}
            onChange={(event) => setFileReference(event.target.value)}
            placeholder="File reference / repository path"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !title || !evidenceType || !fileReference}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
          >
            {mutation.isPending ? "Saving..." : "Link Evidence"}
          </button>
        </div>

        <div className="space-y-3">
          {audit.evidenceItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-slate-500">
              No evidence linked yet.
            </div>
          ) : (
            audit.evidenceItems.map((item) => (
              <article key={item.id} className="rounded-2xl border border-border bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.evidenceType} | {formatDate(item.createdAt)}
                </p>
                <p className="mt-2 text-sm text-slate-600">{item.fileReference}</p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
