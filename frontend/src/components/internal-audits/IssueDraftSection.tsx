import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  addInternalAuditIssue,
  closeInternalAuditIssue,
  recordIssueManagementResponse,
  type InternalAuditRecord
} from "@/lib/internal-audits/api";
import { StatusBadge } from "@/components/common/StatusBadge";

type IssueDraftSectionProps = {
  audit: InternalAuditRecord;
};

export function IssueDraftSection({ audit }: IssueDraftSectionProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [issueText, setIssueText] = useState("");
  const [riskRating, setRiskRating] = useState("High");
  const [rootCause, setRootCause] = useState("");
  const [recommendation, setRecommendation] = useState("");

  const createMutation = useMutation({
    mutationFn: () =>
      addInternalAuditIssue(audit.id, {
        title,
        issueText,
        riskRating,
        rootCause: rootCause || null,
        recommendation: recommendation || null
      }),
    onSuccess: async () => {
      setTitle("");
      setIssueText("");
      setRiskRating("High");
      setRootCause("");
      setRecommendation("");
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
    }
  });

  const responseMutation = useMutation({
    mutationFn: ({ issueId, response }: { issueId: string; response: string }) =>
      recordIssueManagementResponse(audit.id, issueId, response),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
    }
  });

  const closeMutation = useMutation({
    mutationFn: ({ issueId, remarks }: { issueId: string; remarks: string }) =>
      closeInternalAuditIssue(audit.id, issueId, remarks),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Issue Drafting And Management Response</h2>
      <div className="mt-5 grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-3">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Issue title"
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <textarea
            value={issueText}
            onChange={(event) => setIssueText(event.target.value)}
            placeholder="Draft the observation or para narrative"
            className="min-h-28 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
          <div className="grid gap-3 md:grid-cols-3">
            <select
              value={riskRating}
              onChange={(event) => setRiskRating(event.target.value)}
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              {["Low", "Medium", "High", "Critical"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <input
              value={rootCause}
              onChange={(event) => setRootCause(event.target.value)}
              placeholder="Root cause"
              className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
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
            disabled={createMutation.isPending || !title || !issueText}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
          >
            {createMutation.isPending ? "Saving..." : "Draft Issue"}
          </button>
        </div>

        <div className="space-y-3">
          {audit.issues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-slate-500">
              No issues drafted yet.
            </div>
          ) : (
            audit.issues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                onAddResponse={(response) => responseMutation.mutate({ issueId: issue.id, response })}
                onClose={(remarks) => closeMutation.mutate({ issueId: issue.id, remarks })}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}

function IssueCard({
  issue,
  onAddResponse,
  onClose
}: {
  issue: InternalAuditRecord["issues"][number];
  onAddResponse: (response: string) => void;
  onClose: (remarks: string) => void;
}) {
  const [response, setResponse] = useState("");
  const [closureRemarks, setClosureRemarks] = useState("");

  return (
    <article className="rounded-2xl border border-border bg-slate-50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Para {issue.paraNumber}: {issue.title}
          </p>
          <p className="mt-1 text-sm text-slate-600">{issue.issueText}</p>
        </div>
        <StatusBadge label={issue.status.replace(/_/g, " ")} variant={issue.status === "CLOSED" ? "success" : "warning"} />
      </div>

      <p className="mt-2 text-xs text-slate-500">Risk: {issue.riskRating}</p>
      {issue.managementResponse ? (
        <p className="mt-2 rounded-xl bg-white px-3 py-2 text-sm text-slate-600">
          Management response: {issue.managementResponse}
        </p>
      ) : null}

      <div className="mt-4 space-y-2">
        <textarea
          value={response}
          onChange={(event) => setResponse(event.target.value)}
          placeholder="Management response"
          className="min-h-20 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="button"
          onClick={() => {
            onAddResponse(response);
            setResponse("");
          }}
          disabled={!response}
          className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-slate-700 disabled:opacity-60"
        >
          Save Management Response
        </button>
      </div>

      <div className="mt-4 space-y-2">
        <textarea
          value={closureRemarks}
          onChange={(event) => setClosureRemarks(event.target.value)}
          placeholder="Closure remarks"
          className="min-h-20 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="button"
          onClick={() => {
            onClose(closureRemarks);
            setClosureRemarks("");
          }}
          disabled={!closureRemarks}
          className="inline-flex h-10 items-center justify-center rounded-xl border border-emerald-200 px-4 text-sm font-medium text-emerald-700 disabled:opacity-60"
        >
          Close Issue
        </button>
      </div>
    </article>
  );
}
