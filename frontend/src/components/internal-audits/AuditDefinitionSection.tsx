import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  assignInternalAuditMembers,
  type AssignmentRecord,
  type InternalAuditRecord,
  updateInternalAuditDefinition
} from "@/lib/internal-audits/api";

export function AuditDefinitionSection({ audit }: { audit: InternalAuditRecord }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(audit.title);
  const [objective, setObjective] = useState(audit.objective);
  const [scopeSummary, setScopeSummary] = useState(audit.scopeSummary);
  const [checklistMasterId, setChecklistMasterId] = useState(audit.checklistMasterId ?? "");
  const [assigneeUserId, setAssigneeUserId] = useState("");
  const [assigneeRole, setAssigneeRole] = useState("AUDITOR");

  useEffect(() => {
    setTitle(audit.title);
    setObjective(audit.objective);
    setScopeSummary(audit.scopeSummary);
    setChecklistMasterId(audit.checklistMasterId ?? "");
  }, [audit.title, audit.objective, audit.scopeSummary, audit.checklistMasterId]);

  const definitionMutation = useMutation({
    mutationFn: () =>
      updateInternalAuditDefinition(audit.id, {
        title,
        objective,
        scopeSummary,
        checklistMasterId: checklistMasterId || null
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
      await queryClient.invalidateQueries({ queryKey: ["internal-audits"] });
    }
  });

  const assignmentMutation = useMutation({
    mutationFn: () =>
      assignInternalAuditMembers(audit.id, [
        ...audit.assignments.map((item) => ({
          userId: item.user.id,
          assignmentRole: item.assignmentRole
        })),
        {
          userId: assigneeUserId,
          assignmentRole: assigneeRole
        }
      ]),
    onSuccess: async () => {
      setAssigneeUserId("");
      setAssigneeRole("AUDITOR");
      await queryClient.invalidateQueries({ queryKey: ["internal-audit", audit.id] });
      await queryClient.invalidateQueries({ queryKey: ["internal-audits"] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Definition And Assignment</h2>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_0.95fr]">
        <div className="space-y-3">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            placeholder="Audit title"
          />
          <textarea
            value={objective}
            onChange={(event) => setObjective(event.target.value)}
            className="min-h-24 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            placeholder="Objective"
          />
          <textarea
            value={scopeSummary}
            onChange={(event) => setScopeSummary(event.target.value)}
            className="min-h-24 w-full rounded-xl border border-border px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            placeholder="Scope summary"
          />
          <input
            value={checklistMasterId}
            onChange={(event) => setChecklistMasterId(event.target.value)}
            className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            placeholder="Checklist version id"
          />
          <button
            type="button"
            onClick={() => definitionMutation.mutate()}
            disabled={definitionMutation.isPending}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
          >
            {definitionMutation.isPending ? "Saving..." : "Update Definition"}
          </button>
        </div>

        <div>
          <div className="rounded-2xl border border-border bg-slate-50 p-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Assignments</h3>
            <div className="mt-4 space-y-3">
              {audit.assignments.length === 0 ? (
                <p className="text-sm text-slate-500">No assignments configured.</p>
              ) : (
                audit.assignments.map((assignment) => <AssignmentCard key={assignment.id} assignment={assignment} />)
              )}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <input
              value={assigneeUserId}
              onChange={(event) => setAssigneeUserId(event.target.value)}
              placeholder="User id"
              className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <select
              value={assigneeRole}
              onChange={(event) => setAssigneeRole(event.target.value)}
              className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              {["LEAD_AUDITOR", "AUDITOR", "REVIEWER"].map((value) => (
                <option key={value} value={value}>
                  {value.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => assignmentMutation.mutate()}
              disabled={assignmentMutation.isPending || !assigneeUserId}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700 disabled:opacity-70"
            >
              {assignmentMutation.isPending ? "Assigning..." : "Add Assignment"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function AssignmentCard({ assignment }: { assignment: AssignmentRecord }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4">
      <p className="text-sm font-semibold text-slate-900">{assignment.user.fullName}</p>
      <p className="mt-1 text-xs text-slate-500">
        {assignment.assignmentRole.replace(/_/g, " ")} | {assignment.user.email}
      </p>
    </div>
  );
}
