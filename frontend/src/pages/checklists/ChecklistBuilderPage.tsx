import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ChecklistBuilder, type ChecklistBuilderValues } from "@/components/checklists/ChecklistBuilder";
import {
  approveChecklistPublish,
  createChecklist,
  getChecklistDetail,
  rejectChecklistPublish,
  requestChecklistPublish,
  updateChecklist
} from "@/lib/checklists/api";
import { useAuthStore } from "@/store/authStore";

type ChecklistBuilderPageProps = {
  checklistId?: string;
};

export function ChecklistBuilderPage({ checklistId }: ChecklistBuilderPageProps) {
  const queryClient = useQueryClient();
  const canApprove = useAuthStore((state) => state.hasPermission(["audit.plan.approve", "approval.approve"]));

  const detailQuery = useQuery({
    queryKey: ["checklist-detail", checklistId],
    queryFn: () => getChecklistDetail(checklistId!),
    enabled: Boolean(checklistId)
  });

  const createMutation = useMutation({
    mutationFn: createChecklist,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["checklists"] });
    }
  });

  const updateMutation = useMutation({
    mutationFn: (values: ChecklistBuilderValues) => updateChecklist(checklistId!, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["checklist-detail", checklistId] });
      await queryClient.invalidateQueries({ queryKey: ["checklists"] });
    }
  });

  const publishMutation = useMutation({
    mutationFn: () =>
      requestChecklistPublish(checklistId!, {
        effectiveFrom: new Date().toISOString(),
        reviewRemarks: "Submitted for controlled publish approval"
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["checklist-detail", checklistId] });
      await queryClient.invalidateQueries({ queryKey: ["checklists"] });
    }
  });

  const approveMutation = useMutation({
    mutationFn: () => approveChecklistPublish(checklistId!, "Checklist approved for publication"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["checklist-detail", checklistId] });
      await queryClient.invalidateQueries({ queryKey: ["checklists"] });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: () => rejectChecklistPublish(checklistId!, "Checklist requires control wording or evidence revisions"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["checklist-detail", checklistId] });
      await queryClient.invalidateQueries({ queryKey: ["checklists"] });
    }
  });

  const checklist = detailQuery.data?.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Checklist Builder"
        title={checklistId ? "Edit Checklist Version" : "Create Checklist Version"}
        description="Build item structures, define response models, assign evidence and weighted scoring, and submit for publish approval."
        actions={
          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700"
              to="/checklists"
            >
              Back to Library
            </Link>
            {checklist ? (
              <StatusBadge
                label={checklist.status.replace(/_/g, " ")}
                variant={checklist.status === "PUBLISHED" ? "success" : checklist.status === "PENDING_PUBLISH" ? "warning" : "default"}
              />
            ) : null}
            {checklistId && checklist?.status === "DRAFT" ? (
              <button
                type="button"
                onClick={() => publishMutation.mutate()}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
              >
                {publishMutation.isPending ? "Submitting..." : "Submit for Publish"}
              </button>
            ) : null}
            {checklistId && canApprove && checklist?.status === "PENDING_PUBLISH" ? (
              <>
                <button
                  type="button"
                  onClick={() => approveMutation.mutate()}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 font-medium text-white"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => rejectMutation.mutate()}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-rose-600 px-5 font-medium text-white"
                >
                  Reject
                </button>
              </>
            ) : null}
          </div>
        }
      />

      <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <ChecklistBuilder
          defaultValues={
            checklist
              ? {
                  checklistCode: checklist.checklistCode,
                  title: checklist.title,
                  checklistType: checklist.checklistType,
                  description: checklist.description ?? "",
                  effectiveFrom: checklist.effectiveFrom ?? "",
                  items: checklist.items.map((item) => ({
                    itemCode: item.itemCode,
                    sectionName: item.sectionName ?? "",
                    itemText: item.itemText,
                    guidanceText: item.guidanceText ?? "",
                    mandatoryFlag: item.mandatoryFlag,
                    responseType: item.responseType,
                    weight: item.weight,
                    evidenceRequired: item.evidenceRequired,
                    regulatoryReference: item.regulatoryReference ?? "",
                    policyReference: item.policyReference ?? "",
                    displayOrder: item.displayOrder,
                    activeFlag: item.activeFlag
                  }))
                }
              : undefined
          }
          submitLabel={
            checklistId
              ? updateMutation.isPending
                ? "Updating..."
                : "Update Checklist"
              : createMutation.isPending
                ? "Creating..."
                : "Create Checklist"
          }
          isSubmitting={createMutation.isPending || updateMutation.isPending}
          onSubmit={async (values) => {
            if (checklistId) {
              await updateMutation.mutateAsync(values);
              return;
            }
            await createMutation.mutateAsync(values);
          }}
        />
      </section>
    </div>
  );
}
