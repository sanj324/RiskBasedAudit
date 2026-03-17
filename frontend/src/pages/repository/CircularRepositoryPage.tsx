import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { RepositoryForm } from "@/components/regulatory-repository/RepositoryForm";
import {
  createRepositoryDocument,
  getRepositoryDocuments,
  publishRepositoryDocument
} from "@/lib/regulatory-repository/api";
import { useAuthStore } from "@/store/authStore";

export function CircularRepositoryPage() {
  const queryClient = useQueryClient();
  const canMaintain = useAuthStore((state) => state.hasPermission("compliance.map"));

  const rbiQuery = useQuery({
    queryKey: ["repository-circulars-rbi"],
    queryFn: () => getRepositoryDocuments({ page: 1, pageSize: 50, category: "RBI_CIRCULAR" })
  });

  const nabardQuery = useQuery({
    queryKey: ["repository-circulars-nabard"],
    queryFn: () => getRepositoryDocuments({ page: 1, pageSize: 50, category: "NABARD_CIRCULAR" })
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => createRepositoryDocument(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["repository-circulars-rbi"] });
      await queryClient.invalidateQueries({ queryKey: ["repository-circulars-nabard"] });
    }
  });

  const publishMutation = useMutation({
    mutationFn: (documentId: string) =>
      publishRepositoryDocument(documentId, {
        effectiveFrom: new Date().toISOString(),
        reviewRemarks: "Submitted for approval"
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["repository-circulars-rbi"] });
      await queryClient.invalidateQueries({ queryKey: ["repository-circulars-nabard"] });
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Regulatory Repository"
        title="Circular Repository"
        description="Maintain RBI and NABARD circulars with version lineage, clause-level references, applicability, and maker-checker publication."
      />

      {canMaintain ? (
        <RepositoryForm
          category="RBI_CIRCULAR"
          submitLabel="Create RBI Circular"
          isSubmitting={createMutation.isPending}
          onSubmit={(payload) => createMutation.mutate(payload)}
        />
      ) : null}

      <RepositoryTable
        title="RBI Circular Master"
        items={rbiQuery.data?.data ?? []}
        isLoading={rbiQuery.isLoading}
        onPublish={(documentId) => publishMutation.mutate(documentId)}
      />

      <RepositoryTable
        title="NABARD Circular Master"
        items={nabardQuery.data?.data ?? []}
        isLoading={nabardQuery.isLoading}
        onPublish={(documentId) => publishMutation.mutate(documentId)}
      />
    </div>
  );
}

function RepositoryTable({
  title,
  items,
  isLoading,
  onPublish
}: {
  title: string;
  items: Awaited<ReturnType<typeof getRepositoryDocuments>>["data"];
  isLoading: boolean;
  onPublish: (documentId: string) => void;
}) {
  return (
    <DataTable
      title={title}
      rowKey={(row) => row.id}
      data={items}
      isLoading={isLoading}
      emptyMessage="No repository records available."
      columns={[
        { key: "documentCode", header: "Code" },
        {
          key: "title",
          header: "Title",
          render: (row) => (
            <Link className="font-medium text-blue-700 hover:text-blue-800" to={`/repository/${row.id}/edit`}>
              {row.title}
            </Link>
          )
        },
        { key: "version", header: "Version" },
        {
          key: "status",
          header: "Status",
          render: (row) => (
            <StatusBadge
              label={row.status.replace(/_/g, " ")}
              variant={row.status === "PUBLISHED" ? "success" : row.status === "PENDING_PUBLISH" ? "warning" : "default"}
            />
          )
        },
        {
          key: "actions",
          header: "Actions",
          render: (row) => (
            <div className="flex gap-3">
              <Link className="text-slate-700 hover:text-slate-950" to={`/repository/history/${row.documentCode}`}>
                Versions
              </Link>
              <button type="button" onClick={() => onPublish(row.id)} className="text-blue-700 hover:text-blue-800">
                Publish
              </button>
            </div>
          )
        }
      ]}
    />
  );
}
