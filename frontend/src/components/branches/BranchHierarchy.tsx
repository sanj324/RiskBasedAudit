import type { BranchHierarchyResponse } from "@/lib/branch/api";
import { StatusBadge } from "@/components/common/StatusBadge";

type BranchHierarchyProps = {
  data: BranchHierarchyResponse["data"];
};

export function BranchHierarchy({ data }: BranchHierarchyProps) {
  return (
    <div className="grid gap-4">
      {data.map((organization) => (
        <section key={organization.id} className="rounded-2xl border border-border bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Organization</p>
              <h3 className="mt-1 text-xl font-semibold text-slate-950">{organization.name}</h3>
            </div>
            <StatusBadge label={`${organization.regions.length} regions`} variant="info" />
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {organization.regions.map((region) => (
              <div key={region.id} className="rounded-2xl border border-border bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  {region.regionCode}
                </p>
                <h4 className="mt-1 text-base font-semibold text-slate-900">{region.regionName}</h4>
                <div className="mt-4 space-y-2">
                  {region.branches.map((branch) => (
                    <div key={branch.id} className="rounded-xl border border-border bg-white px-3 py-2">
                      <p className="text-sm font-medium text-slate-900">
                        {branch.branchCode} - {branch.branchName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {branch.branchType} · {branch.city ?? "N/A"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
