import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { BranchForm, type BranchFormValues } from "@/components/branches/BranchForm";
import { BranchHierarchy } from "@/components/branches/BranchHierarchy";
import { createBranch, getBranchHierarchy, getBranches } from "@/lib/branch/api";
import { useAuthStore } from "@/store/authStore";

export function BranchListPage() {
  const queryClient = useQueryClient();
  const hasManagePermission = useAuthStore((state) => state.hasPermission("branches.manage"));
  const hasApprovePermission = useAuthStore((state) => state.hasPermission(["branches.manage", "approval.approve"]));
  const [search, setSearch] = useState("");
  const [branchType, setBranchType] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const branchQuery = useQuery({
    queryKey: ["branches", search, branchType],
    queryFn: () =>
      getBranches({
        page: 1,
        pageSize: 20,
        search: search || undefined,
        branchType: branchType || undefined
      })
  });

  const hierarchyQuery = useQuery({
    queryKey: ["branch-hierarchy"],
    queryFn: getBranchHierarchy
  });

  const createMutation = useMutation({
    mutationFn: (values: BranchFormValues) => createBranch(values),
    onSuccess: async () => {
      setShowCreateForm(false);
      await queryClient.invalidateQueries({ queryKey: ["branches"] });
      await queryClient.invalidateQueries({ queryKey: ["branch-hierarchy"] });
    }
  });

  const pendingRequestCount = useMemo(
    () =>
      branchQuery.data?.data.reduce(
        (count, branch) => count + (branch.changeRequests?.length ?? 0),
        0
      ) ?? 0,
    [branchQuery.data]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Master Data"
        title="Organization / Branch Master"
        description="Manage bank profile hierarchy, branch master attributes, regional mapping, risk categories, and branch lifecycle controls."
        actions={
          <>
            {hasApprovePermission ? (
              <StatusBadge label={`${pendingRequestCount} pending approvals`} variant="warning" />
            ) : null}
            {hasManagePermission ? (
              <button
                type="button"
                onClick={() => setShowCreateForm((current) => !current)}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
              >
                {showCreateForm ? "Hide Branch Form" : "Create Branch"}
              </button>
            ) : null}
          </>
        }
      />

      <section className="grid gap-4 rounded-2xl border border-border bg-white p-5 shadow-soft lg:grid-cols-[1fr_220px_220px]">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Search</label>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search branch code, name, city, state"
            className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Branch Type</label>
          <select
            value={branchType}
            onChange={(event) => setBranchType(event.target.value)}
            className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          >
            <option value="">All types</option>
            {["HEAD_OFFICE", "REGIONAL_OFFICE", "ZONAL_OFFICE", "METRO", "URBAN", "SEMI_URBAN", "RURAL", "SME"].map((value) => (
              <option key={value} value={value}>
                {value.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
        <div className="rounded-2xl border border-border bg-slate-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Records</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{branchQuery.data?.meta?.total ?? "-"}</p>
        </div>
      </section>

      {showCreateForm && hasManagePermission ? (
        <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-lg font-semibold text-slate-950">Create Branch</h2>
          <BranchForm
            submitLabel={createMutation.isPending ? "Submitting..." : "Submit for Approval"}
            isSubmitting={createMutation.isPending}
            onSubmit={async (values) => {
              await createMutation.mutateAsync(values);
            }}
          />
        </section>
      ) : null}

      <DataTable
        title="Branch Registry"
        rowKey={(row) => row.id}
        data={branchQuery.data?.data ?? []}
        isLoading={branchQuery.isLoading}
        error={branchQuery.error instanceof Error ? branchQuery.error.message : null}
        emptyMessage="No branch records matched the current filters."
        columns={[
          { key: "branchCode", header: "Code" },
          {
            key: "branchName",
            header: "Branch",
            render: (row) => (
              <Link className="font-medium text-blue-700 hover:text-blue-800" to={`/branches/${row.id}`}>
                {row.branchName}
              </Link>
            )
          },
          { key: "branchType", header: "Type" },
          { key: "region", header: "Region", render: (row) => row.region?.regionName ?? row.regionName ?? "-" },
          { key: "city", header: "City" },
          {
            key: "riskCategory",
            header: "Risk",
            render: (row) => (
              <StatusBadge
                label={row.riskCategory}
                variant={row.riskCategory === "CRITICAL" ? "danger" : row.riskCategory === "HIGH" ? "warning" : "info"}
              />
            )
          },
          {
            key: "branchStatus",
            header: "Status",
            render: (row) => (
              <StatusBadge label={row.branchStatus} variant={row.branchStatus === "ACTIVE" ? "success" : "default"} />
            )
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <div className="flex gap-2">
                <Link className="text-blue-700 hover:text-blue-800" to={`/branches/${row.id}`}>
                  View
                </Link>
                {hasManagePermission ? (
                  <Link className="text-slate-700 hover:text-slate-900" to={`/branches/${row.id}?mode=edit`}>
                    Edit
                  </Link>
                ) : null}
              </div>
            )
          }
        ]}
      />

      <BranchHierarchy data={hierarchyQuery.data?.data ?? []} />
    </div>
  );
}
