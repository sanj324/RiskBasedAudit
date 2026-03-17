import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { getRepositoryHistory } from "@/lib/regulatory-repository/api";

export function RepositoryVersionHistoryPage({ documentCode }: { documentCode: string }) {
  const query = useQuery({
    queryKey: ["repository-history", documentCode],
    queryFn: () => getRepositoryHistory(documentCode)
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Repository Versioning"
        title={`Version History | ${documentCode}`}
        description="Track draft, pending, published, and superseded versions with maker-checker publication history."
        actions={
          <Link className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700" to="/repository/circulars">
            Back to Repository
          </Link>
        }
      />

      <DataTable
        title="Version History"
        rowKey={(row) => row.id}
        data={query.data?.data ?? []}
        isLoading={query.isLoading}
        emptyMessage="No versions available."
        columns={[
          { key: "version", header: "Version" },
          { key: "title", header: "Title" },
          {
            key: "status",
            header: "Status",
            render: (row) => <StatusBadge label={row.status.replace(/_/g, " ")} variant={row.status === "PUBLISHED" ? "success" : "default"} />
          },
          { key: "publishedAt", header: "Published At", render: (row) => row.publishedAt?.slice(0, 10) ?? "-" }
        ]}
      />
    </div>
  );
}
