import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { BranchForm, type BranchFormValues } from "@/components/branches/BranchForm";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  getBranchDetail,
  getPendingBranchChangeRequests,
  updateBranch
} from "@/lib/branch/api";
import { formatDate } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

type BranchDetailPageProps = {
  branchId: string;
};

export function BranchDetailPage({ branchId }: BranchDetailPageProps) {
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get("mode") === "edit";
  const queryClient = useQueryClient();
  const hasManagePermission = useAuthStore((state) => state.hasPermission("branches.manage"));
  const hasApprovePermission = useAuthStore((state) => state.hasPermission(["branches.manage", "approval.approve"]));

  const branchQuery = useQuery({
    queryKey: ["branch-detail", branchId],
    queryFn: () => getBranchDetail(branchId)
  });

  const pendingRequestsQuery = useQuery({
    queryKey: ["branch-change-requests"],
    queryFn: getPendingBranchChangeRequests,
    enabled: hasApprovePermission
  });

  const updateMutation = useMutation({
    mutationFn: (values: BranchFormValues) => updateBranch(branchId, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["branch-detail", branchId] });
      await queryClient.invalidateQueries({ queryKey: ["branches"] });
    }
  });

  const branch = branchQuery.data?.data;
  const pendingRequest = useMemo(
    () => pendingRequestsQuery.data?.data.find((request) => request.branch?.id === branchId),
    [branchId, pendingRequestsQuery.data]
  );

  if (!branch) {
    return (
      <div className="rounded-2xl border border-border bg-white p-8 shadow-soft">
        {branchQuery.isLoading ? "Loading branch details..." : "Branch details are not available."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Branch Detail"
        title={`${branch.branchCode} · ${branch.branchName}`}
        description="Review hierarchy, business attributes, branch risk posture, and sensitive-change approval history."
        actions={
          <>
            <StatusBadge label={branch.branchStatus} variant={branch.branchStatus === "ACTIVE" ? "success" : "default"} />
            <StatusBadge
              label={branch.riskCategory}
              variant={branch.riskCategory === "CRITICAL" ? "danger" : branch.riskCategory === "HIGH" ? "warning" : "info"}
            />
          </>
        }
      />

      <section className="grid gap-4 lg:grid-cols-3">
        <DetailCard label="Organization" value={branch.organization?.name ?? "N/A"} />
        <DetailCard label="Region" value={branch.region?.regionName ?? branch.regionName ?? "N/A"} />
        <DetailCard label="Zone" value={branch.zoneName ?? "N/A"} />
        <DetailCard label="Type" value={branch.branchType} />
        <DetailCard label="Business Segment" value={branch.businessSegment ?? "N/A"} />
        <DetailCard label="Network Type" value={branch.networkType ?? "N/A"} />
        <DetailCard label="City" value={branch.city ?? "N/A"} />
        <DetailCard label="State" value={branch.state ?? "N/A"} />
        <DetailCard label="Active" value={branch.isActive ? "Yes" : "No"} />
      </section>

      {pendingRequest ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-700">Pending Approval</p>
          <p className="mt-2 text-sm text-amber-900">
            A pending <strong>{pendingRequest.action}</strong> request exists for this branch, submitted on{" "}
            {formatDate(pendingRequest.submittedAt)} by {pendingRequest.maker?.fullName ?? "Unknown maker"}.
          </p>
        </section>
      ) : null}

      {isEditMode && hasManagePermission ? (
        <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-lg font-semibold text-slate-950">Edit Branch</h2>
          <BranchForm
            submitLabel={updateMutation.isPending ? "Submitting..." : "Submit Change"}
            isSubmitting={updateMutation.isPending}
            defaultValues={{
              organizationId: branch.organization?.id,
              regionId: branch.region?.id ?? "",
              branchCode: branch.branchCode,
              branchName: branch.branchName,
              branchType: branch.branchType,
              branchStatus: branch.branchStatus,
              riskCategory: branch.riskCategory,
              zoneName: branch.zoneName ?? "",
              branchCategory: branch.branchCategory ?? "",
              businessSegment: branch.businessSegment ?? "",
              networkType: branch.networkType ?? "",
              state: branch.state ?? "",
              city: branch.city ?? "",
              address: branch.address ?? "",
              pinCode: branch.pinCode ?? "",
              contactEmail: branch.contactEmail ?? "",
              contactPhone: branch.contactPhone ?? "",
              businessHours: branch.businessHours ?? "",
              isActive: branch.isActive,
              reason: ""
            }}
            onSubmit={async (values) => {
              await updateMutation.mutateAsync(values);
            }}
          />
        </section>
      ) : null}

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-slate-950">Change Request History</h2>
        <div className="mt-4 space-y-3">
          {(branch.changeRequests?.length ?? 0) === 0 ? (
            <p className="text-sm text-slate-500">No change requests recorded for this branch.</p>
          ) : (
            branch.changeRequests!.map((request) => (
              <div key={request.id} className="rounded-2xl border border-border bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{request.action}</p>
                    <p className="text-xs text-slate-500">
                      Submitted {formatDate(request.submittedAt)} · Status {request.status}
                    </p>
                  </div>
                  <StatusBadge
                    label={request.status}
                    variant={
                      request.status === "APPROVED"
                        ? "success"
                        : request.status === "REJECTED"
                          ? "danger"
                          : "warning"
                    }
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function DetailCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-semibold text-slate-950">{value}</p>
    </article>
  );
}
