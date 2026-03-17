import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { DataTable } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { deleteDocument, downloadDocument, getDocuments, previewDocument } from "@/lib/evidence/api";
import { formatDate } from "@/lib/utils";

type EvidencePanelProps = {
  branchId?: string;
  internalAuditExecutionId?: string;
  edpAuditExecutionId?: string;
  observationId?: string;
  capaId?: string;
};

export function EvidencePanel(props: EvidencePanelProps) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["documents", props],
    queryFn: () => getDocuments({ page: 1, pageSize: 50, ...props })
  });

  const deleteMutation = useMutation({
    mutationFn: (documentId: string) => deleteDocument(documentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["documents"] });
    }
  });

  return (
    <DataTable
      title="Evidence Documents"
      rowKey={(row) => row.id}
      data={query.data?.data ?? []}
      isLoading={query.isLoading}
      error={query.error instanceof Error ? query.error.message : null}
      emptyMessage="No linked documents available."
      columns={[
        { key: "documentNo", header: "Document No" },
        { key: "originalFileName", header: "File Name" },
        { key: "documentType", header: "Type", render: (row) => row.documentType.replace(/_/g, " ") },
        { key: "uploadedBy", header: "Uploader", render: (row) => row.uploadedBy?.fullName ?? "-" },
        { key: "uploadedAt", header: "Uploaded", render: (row) => formatDate(row.uploadedAt) },
        {
          key: "scan",
          header: "Scan",
          render: (row) => (
            <StatusBadge
              label={row.malwareScanStatus}
              variant={row.malwareScanStatus === "INFECTED" ? "danger" : row.malwareScanStatus === "CLEAN" ? "success" : "warning"}
            />
          )
        },
        {
          key: "actions",
          header: "Actions",
          render: (row) => (
            <div className="flex gap-3">
              {row.previewSupported ? (
                <button type="button" onClick={() => void previewDocument(row.id)} className="text-blue-700 hover:text-blue-800">
                  Preview
                </button>
              ) : null}
              <button type="button" onClick={() => void downloadDocument(row.id, row.originalFileName)} className="text-slate-700 hover:text-slate-950">
                Download
              </button>
              <button type="button" onClick={() => deleteMutation.mutate(row.id)} className="text-rose-700 hover:text-rose-800">
                Delete
              </button>
            </div>
          )
        }
      ]}
    />
  );
}
