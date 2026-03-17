import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { ChecklistVersionHistory } from "@/components/checklists/ChecklistVersionHistory";
import { PageHeader } from "@/components/common/PageHeader";
import { getChecklistVersions } from "@/lib/checklists/api";

type ChecklistVersionHistoryPageProps = {
  checklistCode: string;
};

export function ChecklistVersionHistoryPage({ checklistCode }: ChecklistVersionHistoryPageProps) {
  const versionsQuery = useQuery({
    queryKey: ["checklist-versions", checklistCode],
    queryFn: () => getChecklistVersions(checklistCode)
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Checklist Versioning"
        title={`Version History | ${checklistCode}`}
        description="Track published, pending, superseded, and archived versions with maker-checker publish history."
        actions={
          <Link
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700"
            to="/checklists"
          >
            Back to Library
          </Link>
        }
      />

      <ChecklistVersionHistory versions={versionsQuery.data?.data ?? []} />
    </div>
  );
}
