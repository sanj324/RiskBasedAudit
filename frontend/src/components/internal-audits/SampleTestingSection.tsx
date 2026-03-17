import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addInternalAuditSampleTest, type InternalAuditRecord } from "@/lib/internal-audits/api";
import { formatDate } from "@/lib/utils";

export function SampleTestingSection({ audit }: { audit: InternalAuditRecord }) {
  const queryClient = useQueryClient();
  const [sampleReference, setSampleReference] = useState("");
  const [testArea, setTestArea] = useState("");
  const [testProcedure, setTestProcedure] = useState("");
  const [sampleSize, setSampleSize] = useState("1");
  const [exceptionsNoted, setExceptionsNoted] = useState("");
  const [resultSummary, setResultSummary] = useState("");

  const mutation = useMutation({
    mutationFn: async () =>
      addInternalAuditSampleTest(audit.id, {
        sampleReference,
        testArea,
        testProcedure,
        sampleSize: Number(sampleSize),
        exceptionsNoted: exceptionsNoted || null,
        resultSummary
      }),
    onSuccess: async () => {
      setSampleReference("");
      setTestArea("");
      setTestProcedure("");
      setSampleSize("1");
      setExceptionsNoted("");
      setResultSummary("");
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Sample Testing Notes</h2>
      <div className="mt-5 grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <input
              value={sampleReference}
              onChange={(event) => setSampleReference(event.target.value)}
              placeholder="Sample reference"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={testArea}
              onChange={(event) => setTestArea(event.target.value)}
              placeholder="Test area"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>
          <textarea
            value={testProcedure}
            onChange={(event) => setTestProcedure(event.target.value)}
            placeholder="Testing procedure"
            className="min-h-24 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <div className="grid gap-3 md:grid-cols-2">
            <input
              type="number"
              value={sampleSize}
              onChange={(event) => setSampleSize(event.target.value)}
              placeholder="Sample size"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={exceptionsNoted}
              onChange={(event) => setExceptionsNoted(event.target.value)}
              placeholder="Exceptions noted"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>
          <textarea
            value={resultSummary}
            onChange={(event) => setResultSummary(event.target.value)}
            placeholder="Result summary"
            className="min-h-24 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !sampleReference || !testArea || !testProcedure || !resultSummary}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
          >
            {mutation.isPending ? "Saving..." : "Add Sample Test"}
          </button>
        </div>

        <div className="space-y-3">
          {audit.sampleTests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-slate-500">
              No sample testing notes recorded yet.
            </div>
          ) : (
            audit.sampleTests.map((item) => (
              <article key={item.id} className="rounded-2xl border border-border bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">{item.sampleReference}</p>
                  <span className="text-xs text-slate-500">{formatDate(item.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{item.testArea}</p>
                <p className="mt-2 text-sm text-slate-600">{item.resultSummary}</p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
