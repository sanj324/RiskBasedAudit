export const appNav = [
  { label: "Dashboard", href: "/dashboard", permissions: ["mis.view"] },
  { label: "Audit Planning", href: "/annual-plans", permissions: ["audit.plan.view"] },
  { label: "Audits", href: "/audits", permissions: ["audit.engagement.view"] },
  { label: "Observations", href: "/observations", permissions: ["observation.view"] },
  { label: "CAPA", href: "/capas", permissions: ["capa.view"] },
  { label: "Approvals", href: "/approvals", permissions: ["approval.view"] },
  { label: "Governance", href: "/audit-trails", permissions: ["audittrail.view"] }
] as const;
