import { z } from "zod";

export const internalAuditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  status: z
    .enum([
      "DRAFT",
      "ASSIGNED",
      "IN_PROGRESS",
      "UNDER_REVIEW",
      "CLARIFICATION_REQUIRED",
      "FINALIZED",
      "ISSUED",
      "MANAGEMENT_RESPONSE_PENDING",
      "CAPA_OPEN",
      "CLOSED",
      "REOPENED"
    ])
    .optional()
});

export const assignmentSchema = z.object({
  userId: z.string().trim().min(1),
  assignmentRole: z.enum(["LEAD_AUDITOR", "AUDITOR", "REVIEWER"])
});

export const createInternalAuditSchema = z.object({
  annualPlanItemId: z.string().trim().min(1),
  checklistMasterId: z.string().trim().optional().nullable(),
  title: z.string().trim().min(3).max(180),
  objective: z.string().trim().min(10).max(1500),
  scopeSummary: z.string().trim().min(10).max(2000),
  assignments: z.array(assignmentSchema).optional().default([])
});

export const updateInternalAuditSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  objective: z.string().trim().min(10).max(1500).optional(),
  scopeSummary: z.string().trim().min(10).max(2000).optional(),
  checklistMasterId: z.string().trim().optional().nullable()
});

export const assignInternalAuditSchema = z.object({
  assignments: z.array(assignmentSchema).min(1)
});

export const checklistResponseEntrySchema = z.object({
  checklistItemId: z.string().trim().min(1),
  responseValue: z.string().trim().max(4000).optional().nullable(),
  complianceNarrative: z.string().trim().max(4000).optional().nullable(),
  scoreAwarded: z.coerce.number().min(0).max(100).optional().nullable(),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "REVIEWED"]).default("COMPLETED"),
  reviewerRemarks: z.string().trim().max(2000).optional().nullable()
});

export const saveChecklistResponsesSchema = z.object({
  responses: z.array(checklistResponseEntrySchema).min(1)
});

export const workingPaperSchema = z.object({
  noteTitle: z.string().trim().min(3).max(180),
  noteText: z.string().trim().min(10).max(5000),
  classification: z.string().trim().max(100).optional().nullable()
});

export const sampleTestSchema = z.object({
  sampleReference: z.string().trim().min(2).max(60),
  testArea: z.string().trim().min(3).max(180),
  testProcedure: z.string().trim().min(10).max(3000),
  sampleSize: z.coerce.number().int().min(1).max(100000),
  exceptionsNoted: z.string().trim().max(3000).optional().nullable(),
  resultSummary: z.string().trim().min(10).max(3000)
});

export const issueDraftSchema = z.object({
  title: z.string().trim().min(3).max(180),
  issueText: z.string().trim().min(10).max(5000),
  riskRating: z.string().trim().min(2).max(50),
  rootCause: z.string().trim().max(3000).optional().nullable(),
  recommendation: z.string().trim().max(3000).optional().nullable()
});

export const reviewerNoteSchema = z.object({
  noteText: z.string().trim().min(3).max(3000),
  linkedIssueId: z.string().trim().optional().nullable(),
  noteCategory: z.string().trim().max(100).optional().nullable()
});

export const clarificationSchema = z.object({
  noteText: z.string().trim().min(3).max(3000)
});

export const managementResponseSchema = z.object({
  managementResponse: z.string().trim().min(3).max(4000)
});

export const closeIssueSchema = z.object({
  closureRemarks: z.string().trim().min(3).max(3000)
});

export type InternalAuditQueryDto = z.infer<typeof internalAuditQuerySchema>;
export type CreateInternalAuditDto = z.infer<typeof createInternalAuditSchema>;
export type UpdateInternalAuditDto = z.infer<typeof updateInternalAuditSchema>;
export type AssignInternalAuditDto = z.infer<typeof assignInternalAuditSchema>;
export type SaveChecklistResponsesDto = z.infer<typeof saveChecklistResponsesSchema>;
export type WorkingPaperDto = z.infer<typeof workingPaperSchema>;
export type SampleTestDto = z.infer<typeof sampleTestSchema>;
export type IssueDraftDto = z.infer<typeof issueDraftSchema>;
export type ReviewerNoteDto = z.infer<typeof reviewerNoteSchema>;
export type ClarificationDto = z.infer<typeof clarificationSchema>;
export type ManagementResponseDto = z.infer<typeof managementResponseSchema>;
export type CloseIssueDto = z.infer<typeof closeIssueSchema>;
