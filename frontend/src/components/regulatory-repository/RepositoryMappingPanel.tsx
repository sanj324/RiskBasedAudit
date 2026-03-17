import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getChecklistClauseMappings,
  getObservationClauseMappings,
  getRepositoryDocuments,
  updateChecklistClauseMappings,
  updateObservationClauseMappings
} from "@/lib/regulatory-repository/api";

type RepositoryMappingPanelProps = {
  entityType: "checklist" | "observation";
};

export function RepositoryMappingPanel({ entityType }: RepositoryMappingPanelProps) {
  const queryClient = useQueryClient();
  const [entityId, setEntityId] = useState("");
  const [selectedClauseIds, setSelectedClauseIds] = useState<string[]>([]);

  const repositoryQuery = useQuery({
    queryKey: ["repository-published-documents"],
    queryFn: () => getRepositoryDocuments({ page: 1, pageSize: 100, status: "PUBLISHED" })
  });

  const mappingsQuery = useQuery({
    queryKey: ["repository-mappings", entityType, entityId],
    queryFn: () =>
      entityType === "checklist"
        ? getChecklistClauseMappings(entityId)
        : getObservationClauseMappings(entityId),
    enabled: Boolean(entityId)
  });

  const clauseOptions = useMemo(
    () =>
      (repositoryQuery.data?.data ?? []).flatMap((document) =>
        document.clauses.map((clause) => ({
          id: clause.id,
          label: `${document.documentCode} v${document.version} | ${clause.clauseNo} | ${clause.clauseTitle || clause.clauseText.slice(0, 60)}`
        }))
      ),
    [repositoryQuery.data?.data]
  );

  const mutation = useMutation({
    mutationFn: () =>
      entityType === "checklist"
        ? updateChecklistClauseMappings(entityId, selectedClauseIds)
        : updateObservationClauseMappings(entityId, selectedClauseIds),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["repository-mappings", entityType, entityId] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Mapping UI</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto]">
        <input
          value={entityId}
          onChange={(e) => setEntityId(e.target.value)}
          placeholder={entityType === "checklist" ? "Checklist item id" : "Observation id"}
          className="h-11 rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="button"
          onClick={() =>
            setSelectedClauseIds(
              (mappingsQuery.data?.data ?? []).map((item) => item.regulatoryClause.id)
            )
          }
          className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-slate-700"
        >
          Load Existing
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {clauseOptions.map((clause) => (
          <label key={clause.id} className="flex items-center gap-3 rounded-xl border border-border bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={selectedClauseIds.includes(clause.id)}
              onChange={(e) =>
                setSelectedClauseIds((current) =>
                  e.target.checked ? [...current, clause.id] : current.filter((id) => id !== clause.id)
                )
              }
            />
            <span>{clause.label}</span>
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending || !entityId || selectedClauseIds.length === 0}
        className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
      >
        {mutation.isPending ? "Saving..." : "Save Mapping"}
      </button>
    </section>
  );
}
