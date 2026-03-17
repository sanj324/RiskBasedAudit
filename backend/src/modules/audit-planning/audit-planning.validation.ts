import { z } from "zod";

export const auditUniverseQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  classification: z.enum(["BRANCH", "PROCESS", "PRODUCT", "TECHNOLOGY", "THEMATIC"]).optional(),
  branchId: z.string().trim().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  frequencyModel: z
    .enum(["MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "BIENNIAL", "EVENT_DRIVEN"])
    .optional()
});

export const createAuditableUnitSchema = z.object({
  organizationId: z.string().trim().min(1),
  branchId: z.string().trim().optional().nullable(),
  code: z.string().trim().min(3).max(30),
  name: z.string().trim().min(3).max(150),
  classification: z.enum(["BRANCH", "PROCESS", "PRODUCT", "TECHNOLOGY", "THEMATIC"]),
  auditableEntityType: z.string().trim().min(3).max(100),
  productLine: z.string().trim().max(100).optional().nullable(),
  processArea: z.string().trim().max(100).optional().nullable(),
  thematicArea: z.string().trim().max(100).optional().nullable(),
  frequencyModel: z.enum(["MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "BIENNIAL", "EVENT_DRIVEN"]),
  reviewerUserId: z.string().trim().optional().nullable(),
  manpowerDays: z.coerce.number().int().min(1).max(90),
  isThematicEligible: z.boolean().default(false),
  isSurpriseEligible: z.boolean().default(false),
  concurrentIrregularityScore: z.coerce.number().int().min(0).max(10).default(0),
  cyberExposureScore: z.coerce.number().int().min(0).max(10).default(0),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE")
});

export const riskAssessmentSchema = z.object({
  branchId: z.string().trim().min(1),
  auditableUnitId: z.string().trim().optional().nullable(),
  assessmentYear: z.coerce.number().int().min(2024).max(2100),
  branchSizeScore: z.coerce.number().int().min(0).max(10),
  businessVolumeScore: z.coerce.number().int().min(0).max(10),
  fraudHistoryScore: z.coerce.number().int().min(0).max(10),
  npaTrendScore: z.coerce.number().int().min(0).max(10),
  previousAuditSeverityScore: z.coerce.number().int().min(0).max(10),
  cyberIncidentScore: z.coerce.number().int().min(0).max(10),
  concurrentIrregularityScore: z.coerce.number().int().min(0).max(10),
  staffShortageScore: z.coerce.number().int().min(0).max(10),
  cashOperationRiskScore: z.coerce.number().int().min(0).max(10),
  remarks: z.string().trim().max(500).optional().nullable()
});

export const annualPlanQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  planYear: z.coerce.number().int().optional(),
  status: z.enum(["DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED"]).optional()
});

export const createAnnualPlanSchema = z.object({
  code: z.string().trim().min(3).max(40),
  planYear: z.coerce.number().int().min(2024).max(2100),
  title: z.string().trim().min(3).max(180),
  reviewedByUserId: z.string().trim().optional().nullable(),
  scheduleStartDate: z.string().datetime().optional().nullable(),
  scheduleEndDate: z.string().datetime().optional().nullable()
});

export const generateAnnualPlanSchema = z.object({
  code: z.string().trim().min(3).max(40),
  planYear: z.coerce.number().int().min(2024).max(2100),
  title: z.string().trim().min(3).max(180),
  classification: z.enum(["BRANCH", "PROCESS", "PRODUCT", "TECHNOLOGY", "THEMATIC"]).optional(),
  includeSurpriseAudits: z.boolean().default(true),
  includeThematicAudits: z.boolean().default(true),
  minimumRiskScore: z.coerce.number().min(0).max(100).default(40),
  reviewedByUserId: z.string().trim().optional().nullable(),
  scheduleStartDate: z.string().datetime().optional().nullable(),
  scheduleEndDate: z.string().datetime().optional().nullable()
});

export const annualPlanItemSchema = z.object({
  auditableUnitId: z.string().trim().min(1),
  branchId: z.string().trim().optional().nullable(),
  reviewerUserId: z.string().trim().optional().nullable(),
  auditNature: z.enum(["REGULAR", "THEMATIC", "SURPRISE"]),
  frequencyModel: z.enum(["MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "BIENNIAL", "EVENT_DRIVEN"]),
  calculatedRiskScore: z.coerce.number().min(0).max(100),
  manpowerDays: z.coerce.number().int().min(1).max(90),
  scheduledMonth: z.coerce.number().int().min(1).max(12).optional().nullable(),
  scheduledQuarter: z.enum(["Q1", "Q2", "Q3", "Q4"]).optional().nullable(),
  plannedStartDate: z.string().datetime().optional().nullable(),
  plannedEndDate: z.string().datetime().optional().nullable(),
  rationale: z.string().trim().max(500).optional().nullable()
});

export const updateAnnualPlanSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  reviewedByUserId: z.string().trim().optional().nullable(),
  scheduleStartDate: z.string().datetime().optional().nullable(),
  scheduleEndDate: z.string().datetime().optional().nullable(),
  items: z.array(annualPlanItemSchema).optional()
});

export const reviewPlanSchema = z.object({
  reviewRemarks: z.string().trim().min(3).max(500)
});

export type AuditUniverseQueryDto = z.infer<typeof auditUniverseQuerySchema>;
export type CreateAuditableUnitDto = z.infer<typeof createAuditableUnitSchema>;
export type RiskAssessmentDto = z.infer<typeof riskAssessmentSchema>;
export type AnnualPlanQueryDto = z.infer<typeof annualPlanQuerySchema>;
export type CreateAnnualPlanDto = z.infer<typeof createAnnualPlanSchema>;
export type GenerateAnnualPlanDto = z.infer<typeof generateAnnualPlanSchema>;
export type UpdateAnnualPlanDto = z.infer<typeof updateAnnualPlanSchema>;
export type ReviewPlanDto = z.infer<typeof reviewPlanSchema>;
