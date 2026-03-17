import { z } from "zod";

export const reportCodeEnum = z.enum([
  "AUDIT_REPORT",
  "BRANCH_AUDIT_SUMMARY",
  "PENDING_OBSERVATIONS",
  "CAPA_AGEING",
  "CONCURRENT_IRREGULARITY",
  "EDP_CONTROL_GAP",
  "CYBER_VULNERABILITY_STATUS",
  "COMPLIANCE_EXCEPTION",
  "REPEAT_IRREGULARITY",
  "BOARD_AUDIT_COMMITTEE_SUMMARY",
  "BRANCH_RISK_SCORECARD",
  "OVERDUE_RECTIFICATION"
]);

export const reportFormatEnum = z.enum(["PDF", "EXCEL"]);

export const reportFilterSchema = z.object({
  fromDate: z.string().trim().optional(),
  toDate: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  regionId: z.string().trim().optional(),
  severity: z.string().trim().optional(),
  status: z.string().trim().optional(),
  ownerUserId: z.string().trim().optional(),
  reviewerUserId: z.string().trim().optional()
});

export const generateReportSchema = z.object({
  reportCode: reportCodeEnum,
  format: reportFormatEnum,
  watermarkText: z.string().trim().max(120).optional(),
  isFinal: z.boolean().default(false),
  signedByUserId: z.string().trim().optional().nullable(),
  filters: reportFilterSchema.default({})
});

export const reportHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  reportCode: reportCodeEnum.optional(),
  format: reportFormatEnum.optional()
});

export type GenerateReportDto = z.infer<typeof generateReportSchema>;
export type ReportHistoryQueryDto = z.infer<typeof reportHistoryQuerySchema>;
