import { z } from "zod";

export const edpAuditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  status: z
    .enum(["DRAFT", "ASSIGNED", "IN_PROGRESS", "UNDER_REVIEW", "FINALIZED", "ISSUED", "CLOSED", "REOPENED"])
    .optional()
});

export const edpAssignmentSchema = z.object({
  userId: z.string().trim().min(1),
  assignmentRole: z.enum(["LEAD_AUDITOR", "AUDITOR", "REVIEWER"])
});

export const createEdpAuditSchema = z.object({
  annualPlanItemId: z.string().trim().min(1),
  checklistMasterId: z.string().trim().optional().nullable(),
  title: z.string().trim().min(3).max(180),
  objective: z.string().trim().min(10).max(1500),
  scopeSummary: z.string().trim().min(10).max(2000),
  assignments: z.array(edpAssignmentSchema).optional().default([])
});

export const updateEdpAuditSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  objective: z.string().trim().min(10).max(1500).optional(),
  scopeSummary: z.string().trim().min(10).max(2000).optional(),
  checklistMasterId: z.string().trim().optional().nullable()
});

export const assignEdpAuditSchema = z.object({
  assignments: z.array(edpAssignmentSchema).min(1)
});

export const edpResponseSchema = z.object({
  checklistItemId: z.string().trim().min(1),
  responseValue: z.string().trim().max(4000).optional().nullable(),
  complianceNarrative: z.string().trim().max(4000).optional().nullable(),
  scoreAwarded: z.coerce.number().min(0).max(100).optional().nullable(),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "REVIEWED"]).default("COMPLETED"),
  evidenceReference: z.string().trim().max(255).optional().nullable()
});

export const saveEdpResponsesSchema = z.object({
  responses: z.array(edpResponseSchema).min(1)
});

export const addEdpEvidenceSchema = z.object({
  title: z.string().trim().min(3).max(180),
  evidenceType: z.string().trim().min(2).max(100),
  fileReference: z.string().trim().min(3).max(500),
  linkedChecklistItemId: z.string().trim().optional().nullable(),
  linkedFindingId: z.string().trim().optional().nullable()
});

export const addEdpFindingSchema = z.object({
  title: z.string().trim().min(3).max(180),
  domainArea: z.string().trim().min(3).max(150),
  observationText: z.string().trim().min(10).max(5000),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  recommendation: z.string().trim().min(10).max(3000)
});

export const updateEdpFindingStatusSchema = z.object({
  status: z.enum(["DRAFT", "OPEN", "UNDER_REVIEW", "FINALIZED", "CLOSED", "REOPENED"])
});

export type EdpAuditQueryDto = z.infer<typeof edpAuditQuerySchema>;
export type CreateEdpAuditDto = z.infer<typeof createEdpAuditSchema>;
export type UpdateEdpAuditDto = z.infer<typeof updateEdpAuditSchema>;
export type AssignEdpAuditDto = z.infer<typeof assignEdpAuditSchema>;
export type SaveEdpResponsesDto = z.infer<typeof saveEdpResponsesSchema>;
export type AddEdpEvidenceDto = z.infer<typeof addEdpEvidenceSchema>;
export type AddEdpFindingDto = z.infer<typeof addEdpFindingSchema>;
export type UpdateEdpFindingStatusDto = z.infer<typeof updateEdpFindingStatusSchema>;
