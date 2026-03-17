import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { EdpChecklistScoringView } from "@/components/edp-audits/EdpChecklistScoringView";
import { PageHeader } from "@/components/common/PageHeader";
import { getEdpAuditDetail } from "@/lib/edp-audits/api";

type EdpAuditScoringPageProps = {
  auditId: string;
};

export function EdpAuditScoringPage({ auditId }: EdpAuditScoringPageProps) {
  const auditQuery = useQuery({
    queryKey: ["edp-audit", auditId],
    queryFn: () => getEdpAuditDetail(auditId)
  });

  const audit = auditQuery.data?.data;

  if (!audit) {
    return <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">{auditQuery.isLoading ? "Loading scoring view..." : "EDP audit not found."}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="EDP / IS Audit"
        title={`${audit.auditNo} | Checklist And Scoring`}
        description="Execute control checklist testing and maintain weighted technical audit scoring."
        actions={
          <Link className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700" to={`/edp-audits/${audit.id}`}>
            Back to Audit
          </Link>
        }
      />

      <EdpChecklistScoringView audit={audit} />
    </div>
  );
}
