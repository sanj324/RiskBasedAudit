import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addEdpFinding, type EdpAuditRecord, updateEdpFindingStatus } from "@/lib/edp-audits/api";
import { StatusBadge } from "@/components/common/StatusBadge";

export function EdpFindingsRegister({ audit }: { audit: EdpAuditRecord }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [domainArea, setDomainArea] = useState("");
  const [observationText, setObservationText] = useState("");
  const [severity, setSeverity] = useState("HIGH");
  const [recommendation, setRecommendation] = useState("");

  const createMutation = useMutation({
    mutationFn: () =>
      addEdpFinding(audit.id, {
        title,
        domainArea,
        observationText,
        severity,
        recommendation
      }),
    onSuccess: async () => {
      setTitle("");
      setDomainArea("");
      setObservationText("");
      setSeverity("HIGH");
      setRecommendation("");
      await queryClient.invalidateQueries({ queryKey: ["edp-audit", audit.id] });
    }
  });

  const statusMutation = useMutation({
    mutationFn: ({ findingId, status }: { findingId: string; status: string }) =>
      updateEdpFindingStatus(audit.id, findingId, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["edp-audit", audit.id] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Findings Register</h2>
      <div className="mt-5 grid gap-4 xl:grid-cols-[1.05fr_1fr]">
        <div className="space-y-3">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Finding title"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <input
            value={domainArea}
            onChange={(event) => setDomainArea(event.target.value)}
            placeholder="Domain area"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <textarea
            value={observationText}
            onChange={(event) => setObservationText(event.target.value)}
            placeholder="Observation"
            className="min-h-24 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <div className="grid gap-3 md:grid-cols-2">
            <select
              value={severity}
              onChange={(event) => setSeverity(event.target.value)}
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <input
              value={recommendation}
              onChange={(event) => setRecommendation(event.target.value)}
              placeholder="Recommendation"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
          </div>
          <button
            type="button"
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending || !title || !domainArea || !observationText || !recommendation}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
          >
            {createMutation.isPending ? "Saving..." : "Add Finding"}
          </button>
        </div>

        <div className="space-y-3">
          {audit.findings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-slate-500">
              No findings raised yet.
            </div>
          ) : (
            audit.findings.map((finding) => (
              <article key={finding.id} className="rounded-2xl border border-border bg-slate-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{finding.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{finding.domainArea}</p>
                  </div>
                  <StatusBadge label={finding.severity} variant={finding.severity === "CRITICAL" ? "danger" : "warning"} />
                </div>
                <p className="mt-2 text-sm text-slate-600">{finding.observationText}</p>
                <p className="mt-2 text-sm text-slate-600">Recommendation: {finding.recommendation}</p>
                <div className="mt-3 flex items-center gap-3">
                  <StatusBadge label={finding.status.replace(/_/g, " ")} variant="info" />
                  <select
                    defaultValue={finding.status}
                    onChange={(event) => statusMutation.mutate({ findingId: finding.id, status: event.target.value })}
                    className="h-10 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                  >
                    {["DRAFT", "OPEN", "UNDER_REVIEW", "FINALIZED", "CLOSED", "REOPENED"].map((value) => (
                      <option key={value} value={value}>
                        {value.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
