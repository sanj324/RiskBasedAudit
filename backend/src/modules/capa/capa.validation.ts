import { z } from "zod";

export const capaQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  ownerUserId: z.string().trim().optional(),
  status: z
    .enum([
      "OPEN",
      "IN_PROGRESS",
      "EXTENSION_REQUESTED",
      "EXTENSION_APPROVED",
      "CLOSURE_SUBMITTED",
      "VALIDATED",
      "CLOSED",
      "REOPENED"
    ])
    .optional(),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  overdueOnly: z.coerce.boolean().optional()
});

export const createCapaSchema = z.object({
  observationId: z.string().trim().min(1),
  actionPlan: z.string().trim().min(10).max(4000),
  actionOwnerUserId: z.string().trim().min(1),
  targetDate: z.coerce.date()
});

export const updateCapaSchema = z.object({
  actionPlan: z.string().trim().min(10).max(4000).optional(),
  actionOwnerUserId: z.string().trim().min(1).optional(),
  targetDate: z.coerce.date().optional()
});

export const progressUpdateSchema = z.object({
  progressNote: z.string().trim().min(3).max(3000),
  completionPercent: z.coerce.number().min(0).max(100),
  evidenceReferences: z.array(z.string().trim().min(1).max(300)).default([])
});

export const extensionRequestSchema = z.object({
  requestedTargetDate: z.coerce.date(),
  reason: z.string().trim().min(5).max(2000)
});

export const extensionApprovalSchema = z.object({
  approverRemarks: z.string().trim().min(3).max(2000),
  action: z.enum(["APPROVE", "REJECT"])
});

export const closureSubmissionSchema = z.object({
  remarks: z.string().trim().min(3).max(3000).optional(),
  residualRiskAccepted: z.boolean().default(false),
  residualRiskRemarks: z.string().trim().max(2000).optional().nullable()
});

export const validationSchema = z.object({
  auditValidationRemarks: z.string().trim().min(3).max(3000)
});

export const closeCapaSchema = z.object({
  remarks: z.string().trim().min(3).max(3000).optional()
});

export type CapaQueryDto = z.infer<typeof capaQuerySchema>;
export type CreateCapaDto = z.infer<typeof createCapaSchema>;
export type UpdateCapaDto = z.infer<typeof updateCapaSchema>;
export type ProgressUpdateDto = z.infer<typeof progressUpdateSchema>;
export type ExtensionRequestDto = z.infer<typeof extensionRequestSchema>;
export type ExtensionApprovalDto = z.infer<typeof extensionApprovalSchema>;
export type ClosureSubmissionDto = z.infer<typeof closureSubmissionSchema>;
export type ValidationDto = z.infer<typeof validationSchema>;
export type CloseCapaDto = z.infer<typeof closeCapaSchema>;
