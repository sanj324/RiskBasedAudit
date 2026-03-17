import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { PageHeader } from "@/components/common/PageHeader";
import { RepositoryForm } from "@/components/regulatory-repository/RepositoryForm";
import {
  approveRepositoryDocument,
  getRepositoryDocument,
  rejectRepositoryDocument,
  updateRepositoryDocument
} from "@/lib/regulatory-repository/api";

export function RepositoryFormPage({ documentId }: { documentId: string }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["repository-document", documentId],
    queryFn: () => getRepositoryDocument(documentId),
    enabled: Boolean(documentId)
  });

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => updateRepositoryDocument(documentId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["repository-document", documentId] });
      await queryClient.invalidateQueries({ queryKey: ["repository-circulars-rbi"] });
      await queryClient.invalidateQueries({ queryKey: ["repository-circulars-nabard"] });
      await queryClient.invalidateQueries({ queryKey: ["repository-policies"] });
      await queryClient.invalidateQueries({ queryKey: ["repository-sops"] });
    }
  });

  const approveMutation = useMutation({
    mutationFn: () => approveRepositoryDocument(documentId, window.prompt("Approval remarks") || "Approved"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["repository-document", documentId] });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: () => rejectRepositoryDocument(documentId, window.prompt("Rejection remarks") || "Rejected"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["repository-document", documentId] });
    }
  });

  const document = query.data?.data;

  if (!document) {
    return <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">{query.isLoading ? "Loading repository document..." : "Repository document not found."}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Repository Maintenance"
        title={`${document.documentCode} | ${document.title}`}
        description={`Category ${document.category.replace(/_/g, " ")} | Version ${document.version} | Status ${document.status.replace(/_/g, " ")}`}
        actions={
          <>
            <button type="button" onClick={() => approveMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-emerald-200 px-5 font-medium text-emerald-700">
              Approve
            </button>
            <button type="button" onClick={() => rejectMutation.mutate()} className="inline-flex h-11 items-center justify-center rounded-xl border border-rose-200 px-5 font-medium text-rose-700">
              Reject
            </button>
          </>
        }
      />

      <RepositoryForm
        initialValue={document}
        category={document.category as "RBI_CIRCULAR" | "NABARD_CIRCULAR" | "INTERNAL_POLICY" | "SOP_DOCUMENT"}
        submitLabel="Update Repository Document"
        isSubmitting={updateMutation.isPending}
        onSubmit={(payload) => updateMutation.mutate(payload)}
      />
    </div>
  );
}
