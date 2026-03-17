import { z } from "zod";

const dateString = z
  .string()
  .trim()
  .optional()
  .refine((value) => !value || !Number.isNaN(Date.parse(value)), {
    message: "Invalid date value"
  });

export const dashboardFilterSchema = z.object({
  fromDate: dateString,
  toDate: dateString,
  branchId: z.string().trim().optional(),
  regionId: z.string().trim().optional(),
  auditType: z.string().trim().optional(),
  severity: z.string().trim().optional(),
  status: z.string().trim().optional(),
  ownerUserId: z.string().trim().optional(),
  reviewerUserId: z.string().trim().optional()
});

export type DashboardFilterDto = z.infer<typeof dashboardFilterSchema>;
