import { PageHeader } from "@/components/common/PageHeader";
import { RepositoryMappingPanel } from "@/components/regulatory-repository/RepositoryMappingPanel";

export function RepositoryMappingPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Compliance Mapping"
        title="Checklist / Observation Mapping"
        description="Map published repository clauses to checklist items and observations for clause-level compliance traceability."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <RepositoryMappingPanel entityType="checklist" />
        <RepositoryMappingPanel entityType="observation" />
      </div>
    </div>
  );
}
