import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { requestCapaExtension, reviewCapaExtension, type CapaRecord } from "@/lib/capas/api";

export function CapaExtensionSection({ capa }: { capa: CapaRecord }) {
  const queryClient = useQueryClient();
  const [requestedTargetDate, setRequestedTargetDate] = useState("");
  const [reason, setReason] = useState("");

  const requestMutation = useMutation({
    mutationFn: () => requestCapaExtension(capa.id, { requestedTargetDate, reason }),
    onSuccess: async () => {
      setRequestedTargetDate("");
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["capa", capa.id] });
      await queryClient.invalidateQueries({ queryKey: ["capas"] });
    }
  });

  const handleReview = async (requestId: string, action: "APPROVE" | "REJECT") => {
    await reviewCapaExtension(capa.id, requestId, {
      action,
      approverRemarks: window.prompt(`${action} remarks`) || `${action}D`
    });
    await queryClient.invalidateQueries({ queryKey: ["capa", capa.id] });
    await queryClient.invalidateQueries({ queryKey: ["capas"] });
  };

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Extension Requests</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <input type="date" value={requestedTargetDate} onChange={(e) => setRequestedTargetDate(e.target.value)} className={inputClassName} />
        <input value={reason} onChange={(e) => setReason(e.target.value)} className={inputClassName} placeholder="Reason" />
        <button type="button" onClick={() => requestMutation.mutate()} disabled={requestMutation.isPending || !requestedTargetDate || !reason.trim()} className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 font-medium text-slate-700 disabled:opacity-70">
          {requestMutation.isPending ? "Submitting..." : "Request Extension"}
        </button>
      </div>

      <div className="mt-6 space-y-3">
        {(capa.extensionRequests ?? []).map((item) => (
          <div key={item.id} className="rounded-xl border border-border bg-slate-50 p-4">
            <p className="text-sm font-medium text-slate-900">{item.reason}</p>
            <p className="mt-1 text-sm text-slate-600">Requested target: {item.requestedTargetDate.slice(0, 10)}</p>
            <p className="mt-1 text-sm text-slate-600">Status: {item.status}</p>
            {item.status === "PENDING" ? (
              <div className="mt-3 flex gap-3">
                <button type="button" onClick={() => void handleReview(item.id, "APPROVE")} className="rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-700">
                  Approve
                </button>
                <button type="button" onClick={() => void handleReview(item.id, "REJECT")} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700">
                  Reject
                </button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

const inputClassName =
  "h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
