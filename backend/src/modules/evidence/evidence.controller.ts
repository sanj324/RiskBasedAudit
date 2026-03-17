import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { EvidenceService } from "./evidence.service";
import { evidenceMetadataSchema, evidenceQuerySchema } from "./evidence.validation";

const evidenceService = new EvidenceService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? [],
    actorBranchIds: req.user?.branchIds ?? [],
    hasAllBranchAccess: req.user?.permissions.includes("branch.all") ?? false
  };
}

export const evidenceController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = evidenceQuerySchema.parse(req.query);
      const result = await evidenceService.list(query, getContext(req));
      res.status(StatusCodes.OK).json(successResponse({ message: "Documents retrieved successfully", data: result.items, meta: result.pagination }));
    } catch (error) {
      next(error);
    }
  },

  upload: async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new Error("File is required");
      }

      const metadata = evidenceMetadataSchema.parse({
        ...req.body,
        tags: parseStringArray(req.body.tags),
        metadataJson: parseJson(req.body.metadataJson)
      });

      const document = await evidenceService.create(req.file, metadata, getContext(req));

      req.addAuditEvent?.({
        module: "evidence",
        action: "document.uploaded",
        entityType: "EvidenceDocument",
        entityId: document.id,
        metadata: { documentNo: document.documentNo, fileName: document.originalFileName }
      });

      res.status(StatusCodes.CREATED).json(successResponse({ message: "Document uploaded successfully", data: document }));
    } catch (error) {
      req.addAuditEvent?.({
        module: "evidence",
        action: "document.upload.failed",
        entityType: "EvidenceDocument",
        metadata: { fileName: req.file?.originalname ?? null }
      });
      next(error);
    }
  },

  download: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const document = await evidenceService.getById(req.params.documentId, getContext(req));
      const stream = evidenceService.getReadStream(document);

      req.addAuditEvent?.({
        module: "evidence",
        action: "document.downloaded",
        entityType: "EvidenceDocument",
        entityId: document.id
      });

      res.setHeader("Content-Type", document.mimeType);
      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(document.originalFileName)}"`);
      stream.pipe(res);
    } catch (error) {
      req.addAuditEvent?.({
        module: "evidence",
        action: "document.download.failed",
        entityType: "EvidenceDocument",
        entityId: req.params.documentId
      });
      next(error);
    }
  },

  preview: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const document = await evidenceService.getById(req.params.documentId, getContext(req));

      if (!document.previewSupported) {
        res.status(StatusCodes.BAD_REQUEST).json(
          successResponse({
            message: "Preview is not supported for this document type",
            data: null
          })
        );
        return;
      }

      const stream = evidenceService.getReadStream(document);

      req.addAuditEvent?.({
        module: "evidence",
        action: "document.previewed",
        entityType: "EvidenceDocument",
        entityId: document.id
      });

      res.setHeader("Content-Type", document.mimeType);
      res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(document.originalFileName)}"`);
      stream.pipe(res);
    } catch (error) {
      next(error);
    }
  },

  delete: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const document = await evidenceService.delete(req.params.documentId, getContext(req));

      req.addAuditEvent?.({
        module: "evidence",
        action: "document.deleted",
        entityType: "EvidenceDocument",
        entityId: document.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Document deleted successfully", data: document }));
    } catch (error) {
      req.addAuditEvent?.({
        module: "evidence",
        action: "document.delete.failed",
        entityType: "EvidenceDocument",
        entityId: req.params.documentId
      });
      next(error);
    }
  }
};

function parseStringArray(value: unknown) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }

  return [];
}

function parseJson(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }

  return JSON.parse(value);
}
