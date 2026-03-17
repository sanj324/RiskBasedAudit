import { z } from "zod";

const categoryEnum = z.enum(["RBI_CIRCULAR", "NABARD_CIRCULAR", "INTERNAL_POLICY", "SOP_DOCUMENT"]);
const statusEnum = z.enum(["DRAFT", "PENDING_PUBLISH", "PUBLISHED", "SUPERSEDED", "ARCHIVED"]);

export const repositoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  category: categoryEnum.optional(),
  status: statusEnum.optional(),
  documentCode: z.string().trim().optional()
});

export const clauseSchema = z.object({
  clauseNo: z.string().trim().min(1).max(80),
  clauseTitle: z.string().trim().max(300).optional().nullable(),
  clauseText: z.string().trim().min(3).max(6000),
  applicability: z.string().trim().max(500).optional().nullable(),
  complianceLinkage: z.string().trim().max(300).optional().nullable(),
  displayOrder: z.coerce.number().int().min(1),
  activeFlag: z.boolean().default(true)
});

export const createRepositoryDocumentSchema = z.object({
  documentCode: z.string().trim().min(3).max(60),
  title: z.string().trim().min(3).max(240),
  category: categoryEnum,
  issuingAuthority: z.string().trim().max(120).optional().nullable(),
  applicability: z.string().trim().min(3).max(1000),
  complianceLinkage: z.string().trim().max(300).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  effectiveFrom: z.string().datetime().optional().nullable(),
  clauses: z.array(clauseSchema).min(1)
});

export const updateRepositoryDocumentSchema = z.object({
  title: z.string().trim().min(3).max(240).optional(),
  issuingAuthority: z.string().trim().max(120).optional().nullable(),
  applicability: z.string().trim().min(3).max(1000).optional(),
  complianceLinkage: z.string().trim().max(300).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  effectiveFrom: z.string().datetime().optional().nullable(),
  supersededAt: z.string().datetime().optional().nullable(),
  clauses: z.array(clauseSchema).min(1).optional()
});

export const publishRepositorySchema = z.object({
  effectiveFrom: z.string().datetime(),
  reviewRemarks: z.string().trim().max(500).optional()
});

export const reviewRepositorySchema = z.object({
  reviewRemarks: z.string().trim().min(3).max(500)
});

export const mappingSchema = z.object({
  clauseIds: z.array(z.string().trim().min(1)).min(1)
});

export type RepositoryQueryDto = z.infer<typeof repositoryQuerySchema>;
export type ClauseDto = z.infer<typeof clauseSchema>;
export type CreateRepositoryDocumentDto = z.infer<typeof createRepositoryDocumentSchema>;
export type UpdateRepositoryDocumentDto = z.infer<typeof updateRepositoryDocumentSchema>;
export type PublishRepositoryDto = z.infer<typeof publishRepositorySchema>;
export type ReviewRepositoryDto = z.infer<typeof reviewRepositorySchema>;
export type MappingDto = z.infer<typeof mappingSchema>;
