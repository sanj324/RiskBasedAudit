import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { RepositoryForm } from "@/components/regulatory-repository/RepositoryForm";
import { createRepositoryDocument, getRepositoryDocuments } from "@/lib/regulatory-repository/api";

export function PolicyRepositoryPage() {
  const queryClient = useQueryClient();

  const policyQuery = useQuery({
    queryKey: ["repository-policies"],
    queryFn: () => getRepositoryDocuments({ page: 1, pageSize: 50, category: "INTERNAL_POLICY" })
  });
  const sopQuery = useQuery({
    queryKey: ["repository-sops"],
    queryFn: () => getRepositoryDocuments({ page: 1, pageSize: 50, category: "SOP_DOCUMENT" })
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => createRepositoryDocument(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["repository-policies"] });
      await queryClient.invalidateQueries({ queryKey: ["repository-sops"] });
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Policy Repository"
        title="Policy / SOP Repository"
        description="Maintain internal policies and SOPs with clause-level controls, applicability, supersession, and downstream audit linkage."
      />

      <RepositoryForm
        category="INTERNAL_POLICY"
        submitLabel="Create Policy"
        isSubmitting={createMutation.isPending}
        onSubmit={(payload) => createMutation.mutate(payload)}
      />

      <RepositoryTable title="Internal Policy Master" items={policyQuery.data?.data ?? []} isLoading={policyQuery.isLoading} />
      <RepositoryTable title="SOP Master" items={sopQuery.data?.data ?? []} isLoading={sopQuery.isLoading} />
    </div>
  );
}

function RepositoryTable({
  title,
  items,
  isLoading
}: {
  title: string;
  items: Awaited<ReturnType<typeof getRepositoryDocuments>>["data"];
  isLoading: boolean;
}) {
  return (
    <DataTable
      title={title}
      rowKey={(row) => row.id}
      data={items}
      isLoading={isLoading}
      emptyMessage="No records available."
      columns={[
        { key: "documentCode", header: "Code" },
        {
          key: "title",
          header: "Document",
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
          render: (row) => <StatusBadge label={row.status.replace(/_/g, " ")} variant={row.status === "PUBLISHED" ? "success" : "default"} />
        }
      ]}
    />
  );
}
