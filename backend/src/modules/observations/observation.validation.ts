import { z } from "zod";

const observationStatusValues = [
  "DRAFT",
  "REVIEWED",
  "APPROVED",
  "ISSUED",
  "RESPONSE_RECEIVED",
  "ACCEPTED",
  "CAPA_IN_PROGRESS",
  "CLOSURE_SUBMITTED",
  "VERIFIED",
  "CLOSED",
  "REOPENED"
] as const;

const observationSeverityValues = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
const residualRiskValues = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

export const observationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  status: z.enum(observationStatusValues).optional(),
  severity: z.enum(observationSeverityValues).optional(),
  ownerUserId: z.string().trim().optional(),
  internalAuditExecutionId: z.string().trim().optional(),
  edpAuditExecutionId: z.string().trim().optional()
});

const observationUpsertBaseSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(4000),
  observation: z.string().trim().min(10).max(5000),
  criteria: z.string().trim().min(3).max(3000),
  condition: z.string().trim().min(3).max(3000),
  cause: z.string().trim().max(3000).optional().nullable(),
  effectRiskImplication: z.string().trim().min(3).max(3000),
  recommendation: z.string().trim().min(3).max(3000),
  severity: z.enum(observationSeverityValues),
  department: z.string().trim().min(2).max(150),
  ownerUserId: z.string().trim().min(1),
  dueDate: z.coerce.date(),
  linkedBranchId: z.string().trim().min(1),
  internalAuditExecutionId: z.string().trim().optional().nullable(),
  edpAuditExecutionId: z.string().trim().optional().nullable(),
  linkedChecklistItemId: z.string().trim().optional().nullable(),
  linkedRegulatoryReferences: z.array(z.string().trim().min(1).max(200)).default([]),
  linkedPolicyReferences: z.array(z.string().trim().min(1).max(200)).default([]),
  linkedEvidenceReferences: z.array(z.string().trim().min(1).max(300)).default([]),
  repeatFindingFlag: z.boolean().default(false),
  residualRisk: z.enum(residualRiskValues).optional().nullable()
});

export const observationUpsertSchema = observationUpsertBaseSchema.superRefine((value, ctx) => {
  if (value.internalAuditExecutionId && value.edpAuditExecutionId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Link the observation to either an internal audit or an EDP audit, not both",
      path: ["internalAuditExecutionId"]
    });
  }
});

export const updateObservationSchema = observationUpsertBaseSchema.partial().superRefine((value, ctx) => {
  if (value.internalAuditExecutionId && value.edpAuditExecutionId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Link the observation to either an internal audit or an EDP audit, not both",
      path: ["internalAuditExecutionId"]
    });
  }
});

export const reviewerRemarksSchema = z.object({
  reviewerRemarks: z.string().trim().min(3).max(4000)
});

export const managementResponseSchema = z.object({
  managementResponse: z.string().trim().min(3).max(4000)
});

export const transitionRemarksSchema = z.object({
  remarks: z.string().trim().min(3).max(3000).optional()
});

export type ObservationQueryDto = z.infer<typeof observationQuerySchema>;
export type CreateObservationDto = z.infer<typeof observationUpsertSchema>;
export type UpdateObservationDto = z.infer<typeof updateObservationSchema>;
export type ReviewerRemarksDto = z.infer<typeof reviewerRemarksSchema>;
export type ManagementResponseDto = z.infer<typeof managementResponseSchema>;
export type TransitionRemarksDto = z.infer<typeof transitionRemarksSchema>;
