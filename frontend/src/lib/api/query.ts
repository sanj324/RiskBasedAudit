export const queryKeys = {
  auth: {
    currentUser: ["auth", "current-user"] as const,
    sessions: ["auth", "sessions"] as const
  },
  users: {
    all: (filters?: unknown) => ["users", filters] as const,
    detail: (userId: string) => ["users", userId] as const
  },
  branches: {
    all: (filters?: unknown) => ["branches", filters] as const,
    detail: (branchId: string) => ["branches", branchId] as const
  },
  auditPlans: {
    universe: (filters?: unknown) => ["audit-universe", filters] as const,
    annualPlans: (filters?: unknown) => ["annual-plans", filters] as const,
    annualPlan: (planId: string) => ["annual-plan", planId] as const
  },
  audits: {
    all: (filters?: unknown) => ["audits", filters] as const,
    detail: (auditId: string) => ["audit", auditId] as const
  },
  checklists: {
    all: (filters?: unknown) => ["checklists", filters] as const,
    detail: (checklistId: string) => ["checklist", checklistId] as const,
    versions: (checklistCode: string) => ["checklist-versions", checklistCode] as const
  },
  observations: {
    all: (filters?: unknown) => ["observations", filters] as const,
    detail: (observationId: string) => ["observation", observationId] as const
  },
  capas: {
    all: (filters?: unknown) => ["capas", filters] as const,
    detail: (capaId: string) => ["capa", capaId] as const
  },
  concurrentAudit: {
    all: (filters?: unknown) => ["concurrent-audits", filters] as const,
    detail: (auditId: string) => ["concurrent-audit", auditId] as const
  },
  edpAudits: {
    all: (filters?: unknown) => ["edp-audits", filters] as const,
    detail: (auditId: string) => ["edp-audit", auditId] as const
  },
  vulnerabilities: {
    all: (filters?: unknown) => ["vulnerabilities", filters] as const,
    detail: (vulnerabilityId: string) => ["vulnerability", vulnerabilityId] as const
  },
  reports: {
    catalog: ["reports", "catalog"] as const,
    history: (filters?: unknown) => ["reports", "history", filters] as const
  },
  approvals: {
    all: (filters?: unknown) => ["approvals", filters] as const,
    detail: (approvalId: string) => ["approval", approvalId] as const
  },
  settings: {
    all: ["settings"] as const
  },
  auditLogs: {
    all: (filters?: unknown) => ["audit-logs", filters] as const,
    detail: (auditLogId: string) => ["audit-log", auditLogId] as const,
    system: (filters?: unknown) => ["system-logs", filters] as const
  }
};
