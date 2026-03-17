import { useQuery } from "@tanstack/react-query";

import { getDocuments, type EvidenceDocument } from "@/lib/evidence/api";

type LinkedDocumentSelectorProps = {
  branchId?: string;
  observationId?: string;
  capaId?: string;
  value: string[];
  onChange: (documentIds: string[]) => void;
};

export function LinkedDocumentSelector({
  branchId,
  observationId,
  capaId,
  value,
  onChange
}: LinkedDocumentSelectorProps) {
  const query = useQuery({
    queryKey: ["linked-document-selector", branchId, observationId, capaId],
    queryFn: () =>
      getDocuments({
        page: 1,
        pageSize: 100,
        branchId,
        observationId,
        capaId
      })
  });

  const items = query.data?.data ?? [];

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Linked Document Selector</h2>
      <div className="mt-4 space-y-3">
        {items.map((document) => (
          <label key={document.id} className="flex items-center gap-3 rounded-xl border border-border bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={value.includes(document.id)}
              onChange={(event) => onChange(toggleDocument(value, document, event.target.checked))}
            />
            <span>{document.documentNo} | {document.originalFileName}</span>
          </label>
        ))}
      </div>
    </section>
  );
}

function toggleDocument(current: string[], document: EvidenceDocument, checked: boolean) {
  return checked ? [...current, document.id] : current.filter((id) => id !== document.id);
}
