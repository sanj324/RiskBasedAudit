import { createHash } from "node:crypto";

import multer from "multer";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";

import { env } from "../../config/env";
import { AppError } from "../../utils/appError";

export const evidenceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  internalAuditExecutionId: z.string().trim().optional(),
  edpAuditExecutionId: z.string().trim().optional(),
  observationId: z.string().trim().optional(),
  capaId: z.string().trim().optional(),
  documentType: z
    .enum([
      "WORKING_PAPER",
      "OBSERVATION_EVIDENCE",
      "CAPA_EVIDENCE",
      "AUDIT_SUPPORT",
      "REGULATORY_REFERENCE",
      "POLICY_REFERENCE",
      "GENERAL"
    ])
    .optional()
});

export const evidenceMetadataSchema = z
  .object({
    documentType: z.enum([
      "WORKING_PAPER",
      "OBSERVATION_EVIDENCE",
      "CAPA_EVIDENCE",
      "AUDIT_SUPPORT",
      "REGULATORY_REFERENCE",
      "POLICY_REFERENCE",
      "GENERAL"
    ]),
    tags: z.array(z.string().trim().min(1).max(100)).default([]),
    branchId: z.string().trim().min(1),
    internalAuditExecutionId: z.string().trim().optional().nullable(),
    edpAuditExecutionId: z.string().trim().optional().nullable(),
    observationId: z.string().trim().optional().nullable(),
    capaId: z.string().trim().optional().nullable(),
    retentionUntil: z.coerce.date().optional().nullable(),
    metadataJson: z.record(z.any()).optional().nullable()
  })
  .superRefine((value, ctx) => {
    const links = [
      value.internalAuditExecutionId,
      value.edpAuditExecutionId,
      value.observationId,
      value.capaId
    ].filter(Boolean);

    if (links.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one linked entity is required",
        path: ["branchId"]
      });
    }
  });

const acceptedMimeTypes = env.FILE_ACCEPTED_MIME_TYPES.split(",").map((item) => item.trim()).filter(Boolean);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.FILE_MAX_SIZE_MB * 1024 * 1024
  },
  fileFilter: (_req, file, callback) => {
    if (!acceptedMimeTypes.includes(file.mimetype)) {
      callback(
        new AppError(
          `Unsupported file type: ${file.mimetype}`,
          StatusCodes.BAD_REQUEST,
          "EVIDENCE_FILE_TYPE_INVALID",
          { acceptedMimeTypes }
        )
      );
      return;
    }

    callback(null, true);
  }
});

export function calculateChecksum(buffer: Buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

export function isPreviewableMimeType(mimeType: string) {
  return ["application/pdf", "image/png", "image/jpeg", "image/jpg", "text/plain"].includes(mimeType);
}

export type EvidenceQueryDto = z.infer<typeof evidenceQuerySchema>;
export type EvidenceMetadataDto = z.infer<typeof evidenceMetadataSchema>;
