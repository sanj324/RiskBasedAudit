import { z } from "zod";

export const branchQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  branchType: z.string().trim().optional(),
  branchStatus: z.string().trim().optional(),
  riskCategory: z.string().trim().optional(),
  regionId: z.string().trim().optional(),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === "true"))
});

export const createBranchSchema = z.object({
  organizationId: z.string().trim().min(1),
  regionId: z.string().trim().optional().nullable(),
  branchCode: z.string().trim().min(3).max(20),
  branchName: z.string().trim().min(3).max(120),
  branchType: z.enum([
    "HEAD_OFFICE",
    "REGIONAL_OFFICE",
    "ZONAL_OFFICE",
    "METRO",
    "URBAN",
    "SEMI_URBAN",
    "RURAL",
    "SME"
  ]),
  branchStatus: z.enum(["ACTIVE", "INACTIVE"]),
  riskCategory: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  zoneName: z.string().trim().max(100).optional().nullable(),
  branchCategory: z.string().trim().max(100).optional().nullable(),
  businessSegment: z.string().trim().max(100).optional().nullable(),
  networkType: z.string().trim().max(100).optional().nullable(),
  regionName: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  address: z.string().trim().max(255).optional().nullable(),
  pinCode: z.string().trim().max(12).optional().nullable(),
  contactEmail: z.string().email().optional().nullable(),
  contactPhone: z.string().trim().max(20).optional().nullable(),
  openedOn: z.string().datetime().optional().nullable(),
  businessHours: z.string().trim().max(100).optional().nullable(),
  isActive: z.boolean().default(true),
  reason: z.string().trim().max(500).optional()
});

export const updateBranchSchema = createBranchSchema.partial().extend({
  reason: z.string().trim().max(500).min(3)
});

export const changeRequestReviewSchema = z.object({
  reviewRemarks: z.string().trim().min(3).max(500)
});

export type BranchQueryDto = z.infer<typeof branchQuerySchema>;
export type CreateBranchDto = z.infer<typeof createBranchSchema>;
export type UpdateBranchDto = z.infer<typeof updateBranchSchema>;
export type ChangeRequestReviewDto = z.infer<typeof changeRequestReviewSchema>;
