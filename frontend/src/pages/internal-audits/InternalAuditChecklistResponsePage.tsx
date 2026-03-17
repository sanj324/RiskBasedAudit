import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { ChecklistResponseSection } from "@/components/internal-audits/ChecklistResponseSection";
import { PageHeader } from "@/components/common/PageHeader";
import { getInternalAuditDetail } from "@/lib/internal-audits/api";

type InternalAuditChecklistResponsePageProps = {
  auditId: string;
};

export function InternalAuditChecklistResponsePage({ auditId }: InternalAuditChecklistResponsePageProps) {
  const auditQuery = useQuery({
    queryKey: ["internal-audit", auditId],
    queryFn: () => getInternalAuditDetail(auditId)
  });

  const audit = auditQuery.data?.data;

  if (!audit) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        {auditQuery.isLoading ? "Loading checklist responses..." : "Audit not found."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Checklist Execution"
        title={`${audit.auditNo} | Checklist Responses`}
        description="Capture checklist completion, scoring, response narratives, and review comments."
        actions={
          <Link
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700"
            to={`/internal-audits/${auditId}`}
          >
            Back to Audit
          </Link>
        }
      />

      <ChecklistResponseSection audit={audit} />
    </div>
  );
}
