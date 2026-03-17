import { useState } from "react";

import { PageHeader } from "@/components/common/PageHeader";
import { DocumentUpload } from "@/components/evidence/DocumentUpload";
import { EvidencePanel } from "@/components/evidence/EvidencePanel";
import { LinkedDocumentSelector } from "@/components/evidence/LinkedDocumentSelector";

export function DocumentsPage() {
  const [branchId, setBranchId] = useState("");
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Evidence & Documents"
        title="Secure Document Vault"
        description="Manage uploaded evidence with branch-scoped authorization, secure preview/download, retention tagging, and reusable linkage across audits, observations, and CAPA."
      />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Branch Filter</span>
          <input value={branchId} onChange={(e) => setBranchId(e.target.value)} className="h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200" placeholder="Optional branch id filter" />
        </label>
      </section>

      <DocumentUpload defaultLinks={{ branchId }} />
      <EvidencePanel branchId={branchId || undefined} />
      <LinkedDocumentSelector branchId={branchId || undefined} value={selectedDocumentIds} onChange={setSelectedDocumentIds} />
    </div>
  );
}
