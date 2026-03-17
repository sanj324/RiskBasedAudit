import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getBranches } from "@/lib/branch/api";
import { uploadDocument } from "@/lib/evidence/api";

type DocumentUploadProps = {
  defaultLinks?: {
    branchId?: string;
    internalAuditExecutionId?: string;
    edpAuditExecutionId?: string;
    observationId?: string;
    capaId?: string;
  };
};

export function DocumentUpload({ defaultLinks }: DocumentUploadProps) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState("GENERAL");
  const [tags, setTags] = useState("");
  const [branchId, setBranchId] = useState(defaultLinks?.branchId ?? "");
  const [retentionUntil, setRetentionUntil] = useState("");

  const branchesQuery = useQuery({
    queryKey: ["evidence-branches"],
    queryFn: () => getBranches({ page: 1, pageSize: 100 })
  });

  const mutation = useMutation({
    mutationFn: () =>
      uploadDocument({
        file: file as File,
        documentType,
        tags: tags.split(",").map((item) => item.trim()).filter(Boolean),
        branchId,
        retentionUntil: retentionUntil || undefined,
        ...defaultLinks
      }),
    onSuccess: async () => {
      setFile(null);
      setTags("");
      setRetentionUntil("");
      await queryClient.invalidateQueries({ queryKey: ["documents"] });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
      <h2 className="text-lg font-semibold text-slate-950">Upload Evidence</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">File</span>
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm text-slate-700" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Document Type</span>
          <select value={documentType} onChange={(e) => setDocumentType(e.target.value)} className={inputClassName}>
            {["WORKING_PAPER", "OBSERVATION_EVIDENCE", "CAPA_EVIDENCE", "AUDIT_SUPPORT", "REGULATORY_REFERENCE", "POLICY_REFERENCE", "GENERAL"].map((item) => (
              <option key={item} value={item}>
                {item.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Branch</span>
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={inputClassName}>
            <option value="">Select branch</option>
            {(branchesQuery.data?.data ?? []).map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.branchCode} | {branch.branchName}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Retention Until</span>
          <input type="date" value={retentionUntil} onChange={(e) => setRetentionUntil(e.target.value)} className={inputClassName} />
        </label>
      </div>
      <label className="mt-4 block space-y-2">
        <span className="text-sm font-medium text-slate-700">Tags</span>
        <input value={tags} onChange={(e) => setTags(e.target.value)} className={inputClassName} placeholder="Comma separated tags" />
      </label>
      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending || !file || !branchId}
        className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:opacity-70"
      >
        {mutation.isPending ? "Uploading..." : "Upload Document"}
      </button>
    </section>
  );
}

const inputClassName =
  "h-11 w-full rounded-xl border border-border px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
