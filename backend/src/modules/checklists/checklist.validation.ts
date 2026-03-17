import { z } from "zod";

const checklistTypeEnum = z.enum([
  "INTERNAL_AUDIT",
  "CONCURRENT_AUDIT",
  "EDP_AUDIT",
  "IS_AUDIT",
  "CYBER_AUDIT",
  "COMPLIANCE_AUDIT",
  "KYC_AML_AUDIT",
  "BRANCH_OPERATIONS_AUDIT"
]);

const responseTypeEnum = z.enum([
  "YES_NO",
  "YES_NO_NA",
  "TEXT",
  "NUMBER",
  "DATE",
  "SINGLE_SELECT",
  "MULTI_SELECT",
  "FILE_UPLOAD"
]);

export const checklistQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  checklistType: checklistTypeEnum.optional(),
  status: z.enum(["DRAFT", "PENDING_PUBLISH", "PUBLISHED", "SUPERSEDED", "ARCHIVED"]).optional(),
  checklistCode: z.string().trim().optional()
});

export const checklistItemSchema = z.object({
  itemCode: z.string().trim().min(1).max(40),
  sectionName: z.string().trim().max(120).optional().nullable(),
  itemText: z.string().trim().min(3).max(1000),
  guidanceText: z.string().trim().max(1000).optional().nullable(),
  mandatoryFlag: z.boolean().default(true),
  responseType: responseTypeEnum,
  weight: z.coerce.number().min(0).max(100),
  evidenceRequired: z.boolean().default(false),
  regulatoryReference: z.string().trim().max(255).optional().nullable(),
  policyReference: z.string().trim().max(255).optional().nullable(),
  displayOrder: z.coerce.number().int().min(1),
  activeFlag: z.boolean().default(true)
});

export const createChecklistSchema = z.object({
  checklistCode: z.string().trim().min(3).max(40),
  title: z.string().trim().min(3).max(180),
  checklistType: checklistTypeEnum,
  description: z.string().trim().max(1000).optional().nullable(),
  effectiveFrom: z.string().datetime().optional().nullable(),
  items: z.array(checklistItemSchema).min(1)
});

export const updateChecklistSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  effectiveFrom: z.string().datetime().optional().nullable(),
  effectiveTo: z.string().datetime().optional().nullable(),
  items: z.array(checklistItemSchema).min(1).optional()
});

export const publishChecklistSchema = z.object({
  effectiveFrom: z.string().datetime(),
  reviewRemarks: z.string().trim().max(500).optional()
});

export const reviewChecklistPublishSchema = z.object({
  reviewRemarks: z.string().trim().min(3).max(500)
});

export type ChecklistQueryDto = z.infer<typeof checklistQuerySchema>;
export type ChecklistItemDto = z.infer<typeof checklistItemSchema>;
export type CreateChecklistDto = z.infer<typeof createChecklistSchema>;
export type UpdateChecklistDto = z.infer<typeof updateChecklistSchema>;
export type PublishChecklistDto = z.infer<typeof publishChecklistSchema>;
export type ReviewChecklistPublishDto = z.infer<typeof reviewChecklistPublishSchema>;
