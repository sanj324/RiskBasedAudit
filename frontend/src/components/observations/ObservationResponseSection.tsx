import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  recordObservationResponse,
  updateObservationReviewerRemarks,
  type ObservationRecord
} from "@/lib/observations/api";

type ObservationResponseSectionProps = {
  observation: ObservationRecord;
};

export function ObservationResponseSection({ observation }: ObservationResponseSectionProps) {
  const queryClient = useQueryClient();
  const [managementResponse, setManagementResponse] = useState(observation.managementResponse ?? "");
  const [reviewerRemarks, setReviewerRemarks] = useState(observation.reviewerRemarks ?? "");

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["observation", observation.id] });
    await queryClient.invalidateQueries({ queryKey: ["observations"] });
  };

  const responseMutation = useMutation({
    mutationFn: () => recordObservationResponse(observation.id, managementResponse),
    onSuccess: refresh
  });

  const reviewerMutation = useMutation({
    mutationFn: () => updateObservationReviewerRemarks(observation.id, reviewerRemarks),
    onSuccess: refresh
  });

  return (
    <section className="grid gap-6 xl:grid-cols-2">
      <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-slate-950">Management Response</h2>
        <textarea
          value={managementResponse}
          onChange={(event) => setManagementResponse(event.target.value)}
          className="mt-4 min-h-[180px] w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="button"
          disabled={responseMutation.isPending || !managementResponse.trim()}
          onClick={() => responseMutation.mutate()}
          className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
        >
          {responseMutation.isPending ? "Saving..." : "Save Response"}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-semibold text-slate-950">Reviewer Remarks</h2>
        <textarea
          value={reviewerRemarks}
          onChange={(event) => setReviewerRemarks(event.target.value)}
          className="mt-4 min-h-[180px] w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="button"
          disabled={reviewerMutation.isPending || !reviewerRemarks.trim()}
          onClick={() => reviewerMutation.mutate()}
          className="mt-4 inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700 disabled:opacity-70"
        >
          {reviewerMutation.isPending ? "Saving..." : "Save Reviewer Remarks"}
        </button>
      </div>
    </section>
  );
}
