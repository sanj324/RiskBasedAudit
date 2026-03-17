import { z } from "zod";

export const approvalQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "ESCALATED", "CANCELLED"]).optional(),
  module: z.string().trim().optional(),
  search: z.string().trim().optional(),
  pendingForMe: z.coerce.boolean().optional()
});

export const createApprovalRequestSchema = z.object({
  module: z.string().trim().min(2).max(100),
  requestType: z.string().trim().min(2).max(100),
  targetEntityType: z.string().trim().min(2).max(120),
  targetEntityId: z.string().trim().optional().nullable(),
  actionLabel: z.string().trim().min(2).max(200),
  currentApproverUserId: z.string().trim().optional().nullable(),
  slaDueAt: z.string().datetime().optional().nullable(),
  beforeSnapshot: z.record(z.any()).optional().nullable(),
  afterSnapshot: z.record(z.any()).optional().nullable(),
  decisionMetadata: z.record(z.any()).optional().nullable()
});

export const decisionSchema = z.object({
  remarks: z.string().trim().min(3).max(2000)
});

export const escalateSchema = z.object({
  remarks: z.string().trim().min(3).max(2000),
  newApproverUserId: z.string().trim().optional().nullable(),
  slaDueAt: z.string().datetime().optional().nullable()
});

export type ApprovalQueryDto = z.infer<typeof approvalQuerySchema>;
export type CreateApprovalRequestDto = z.infer<typeof createApprovalRequestSchema>;
export type DecisionDto = z.infer<typeof decisionSchema>;
export type EscalateDto = z.infer<typeof escalateSchema>;
