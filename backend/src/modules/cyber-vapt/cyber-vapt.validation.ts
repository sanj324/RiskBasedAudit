import { z } from "zod";

export const cyberDashboardQuerySchema = z.object({
  branchId: z.string().trim().optional()
});

export const cyberAssetQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  criticality: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional()
});

export const vulnerabilityQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFORMATIONAL"]).optional(),
  status: z.enum(["OPEN", "REMEDIATION_IN_PROGRESS", "PENDING_RETEST", "VERIFIED", "CLOSED", "REOPENED"]).optional()
});

export const createCyberAssetSchema = z.object({
  branchId: z.string().trim().min(1),
  assetCode: z.string().trim().min(2).max(50),
  assetName: z.string().trim().min(3).max(180),
  assetType: z.string().trim().min(2).max(100),
  criticality: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  environment: z.string().trim().min(2).max(100),
  systemOwnerName: z.string().trim().max(120).optional().nullable(),
  applicationName: z.string().trim().max(180).optional().nullable(),
  ipAddress: z.string().trim().max(100).optional().nullable(),
  hostname: z.string().trim().max(120).optional().nullable(),
  internetFacing: z.boolean().default(false),
  activeFlag: z.boolean().default(true)
});

export const createVulnerabilitySchema = z.object({
  branchId: z.string().trim().min(1),
  cyberAssetId: z.string().trim().min(1),
  vulnerabilityTitle: z.string().trim().min(3).max(180),
  cveReference: z.string().trim().max(80).optional().nullable(),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFORMATIONAL"]),
  exploitability: z.string().trim().min(2).max(100),
  impactedSystem: z.string().trim().min(2).max(180),
  remediationOwnerUserId: z.string().trim().min(1),
  description: z.string().trim().min(10).max(5000),
  recommendation: z.string().trim().min(10).max(3000),
  targetClosureDate: z.string().datetime()
});

export const updateVulnerabilitySchema = z.object({
  vulnerabilityTitle: z.string().trim().min(3).max(180).optional(),
  cveReference: z.string().trim().max(80).optional().nullable(),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFORMATIONAL"]).optional(),
  exploitability: z.string().trim().min(2).max(100).optional(),
  impactedSystem: z.string().trim().min(2).max(180).optional(),
  remediationOwnerUserId: z.string().trim().min(1).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  recommendation: z.string().trim().min(10).max(3000).optional(),
  targetClosureDate: z.string().datetime().optional(),
  status: z.enum(["OPEN", "REMEDIATION_IN_PROGRESS", "PENDING_RETEST", "VERIFIED", "CLOSED", "REOPENED"]).optional()
});

export const retestSchema = z.object({
  retestDate: z.string().datetime(),
  result: z.enum(["PASS", "FAIL", "PARTIAL"]),
  patchVerified: z.boolean().default(false),
  verificationNotes: z.string().trim().max(3000).optional().nullable()
});

export const closeVulnerabilitySchema = z.object({
  closureNotes: z.string().trim().min(3).max(3000)
});

export type CyberDashboardQueryDto = z.infer<typeof cyberDashboardQuerySchema>;
export type CyberAssetQueryDto = z.infer<typeof cyberAssetQuerySchema>;
export type VulnerabilityQueryDto = z.infer<typeof vulnerabilityQuerySchema>;
export type CreateCyberAssetDto = z.infer<typeof createCyberAssetSchema>;
export type CreateVulnerabilityDto = z.infer<typeof createVulnerabilitySchema>;
export type UpdateVulnerabilityDto = z.infer<typeof updateVulnerabilitySchema>;
export type RetestDto = z.infer<typeof retestSchema>;
export type CloseVulnerabilityDto = z.infer<typeof closeVulnerabilitySchema>;
