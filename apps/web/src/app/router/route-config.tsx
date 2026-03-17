export const routeConfig = [
  { path: "/login", isAuthenticated: false },
  { path: "/unauthorized", isAuthenticated: false },
  { path: "/dashboard", isAuthenticated: true, permissions: ["mis.view"] },
  { path: "/users", isAuthenticated: true, permissions: ["users.view"] },
  { path: "/audits", isAuthenticated: true, permissions: ["audit.engagement.view"] },
  {
    path: "/branches/:branchId/audits",
    isAuthenticated: true,
    permissions: ["audit.engagement.view"],
    branchScoped: true
  },
  { path: "/observations", isAuthenticated: true, permissions: ["observation.view"] },
  { path: "/capas", isAuthenticated: true, permissions: ["capa.view"] },
  { path: "/approvals", isAuthenticated: true, permissions: ["approval.view"] }
] as const;
