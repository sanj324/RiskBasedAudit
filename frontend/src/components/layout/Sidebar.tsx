import { ClipboardCheck, FileArchive, FileSearch, Gauge, Landmark, Layers3, ShieldAlert, TriangleAlert } from "lucide-react";
import { NavLink } from "react-router-dom";

import { cn } from "@/lib/utils";
import { useMenuAccess } from "@/store/authStore";

const navigationItems = [
  { label: "Dashboard", to: "/dashboard", icon: Gauge, permissions: ["mis.view"] },
  { label: "Internal Audit MIS", to: "/dashboards/internal-audit", icon: FileSearch, permissions: ["mis.view"] },
  { label: "Concurrent Audit MIS", to: "/dashboards/concurrent-audit", icon: FileSearch, permissions: ["mis.view"] },
  { label: "EDP / IS MIS", to: "/dashboards/edp-is", icon: ShieldAlert, permissions: ["mis.view"] },
  { label: "Cyber Dashboard", to: "/dashboards/cyber-vapt", icon: ShieldAlert, permissions: ["mis.view"] },
  { label: "Branch Risk MIS", to: "/dashboards/branch-risk", icon: Layers3, permissions: ["mis.view"] },
  { label: "Compliance MIS", to: "/dashboards/compliance", icon: ShieldAlert, permissions: ["mis.view"] },
  { label: "Committee Dashboard", to: "/dashboards/audit-committee", icon: Gauge, permissions: ["mis.view"] },
  { label: "Vulnerabilities", to: "/cyber-vapt/vulnerabilities", icon: ShieldAlert, permissions: ["audit.engagement.view"] },
  { label: "Documents", to: "/documents", icon: FileArchive, permissions: ["audit.engagement.view", "observation.view", "capa.view"], match: "any" },
  { label: "Branches", to: "/branches", icon: Layers3, permissions: ["branches.view"] },
  { label: "EDP / IS Audits", to: "/edp-audits", icon: ShieldAlert, permissions: ["audit.engagement.view"] },
  { label: "Internal Audits", to: "/internal-audits", icon: FileSearch, permissions: ["audit.engagement.view"] },
  { label: "Observations", to: "/observations", icon: TriangleAlert, permissions: ["observation.view"] },
  { label: "CAPA Dashboard", to: "/dashboards/capa", icon: ClipboardCheck, permissions: ["mis.view"] },
  { label: "CAPA Register", to: "/capas", icon: ClipboardCheck, permissions: ["capa.view"] },
  { label: "Approvals", to: "/approvals", icon: ClipboardCheck, permissions: ["approval.view", "approval.approve"], match: "any" },
  { label: "Audit Logs", to: "/audit-logs", icon: FileSearch, permissions: ["audittrail.view"] },
  { label: "Reports", to: "/reports", icon: FileArchive, permissions: ["reports.view"] },
  { label: "Report History", to: "/reports/history", icon: FileArchive, permissions: ["reports.view"] },
  { label: "Circular Repository", to: "/repository/circulars", icon: FileSearch, permissions: ["compliance.map"] },
  { label: "Policy Repository", to: "/repository/policies", icon: FileSearch, permissions: ["compliance.map"] },
  { label: "Compliance Mapping", to: "/repository/mappings", icon: FileSearch, permissions: ["compliance.map"] },
  { label: "Checklists", to: "/checklists", icon: FileSearch, permissions: ["audit.plan.view"] },
  { label: "Audit Universe", to: "/planning/audit-universe", icon: Layers3, permissions: ["audit.plan.view"] },
  { label: "Risk Scoring", to: "/planning/risk-scoring", icon: ShieldAlert, permissions: ["audit.plan.view"] },
  { label: "Annual Plans", to: "/planning/annual-plans", icon: FileSearch, permissions: ["audit.plan.view"] }
] as const;

export function Sidebar() {
  return (
    <aside className="hidden border-r border-border bg-slate-950 text-slate-100 lg:flex lg:flex-col">
      <div className="border-b border-white/10 px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-amber-400/10 p-3 text-amber-300">
            <Landmark className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-semibold">RBI Audit Nexus Pro</h1>
            <p className="text-xs text-slate-400">Assurance Control Center</p>
          </div>
        </div>
      </div>

      <div className="flex-1 px-4 py-5">
        <p className="px-3 text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
          Workspace
        </p>
        <nav className="mt-4 space-y-1">
          {navigationItems.map((item) => (
            <SidebarItem key={item.to} {...item} />
          ))}
        </nav>
      </div>
    </aside>
  );
}

function SidebarItem({
  label,
  to,
  icon: Icon,
  permissions,
  match
}: (typeof navigationItems)[number]) {
  const visible = useMenuAccess([...permissions], match ?? "all");

  if (!visible) {
    return null;
  }

  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
          isActive ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
        )
      }
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </NavLink>
  );
}
