import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { RegulatoryRepositoryService } from "./regulatory-repository.service";
import {
  createRepositoryDocumentSchema,
  mappingSchema,
  publishRepositorySchema,
  repositoryQuerySchema,
  reviewRepositorySchema,
  updateRepositoryDocumentSchema
} from "./regulatory-repository.validation";

const regulatoryRepositoryService = new RegulatoryRepositoryService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? []
  };
}

export const regulatoryRepositoryController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = repositoryQuerySchema.parse(req.query);
      const result = await regulatoryRepositoryService.list(query);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Repository documents retrieved successfully",
          data: result.items,
          meta: result.pagination
        })
      );
    } catch (error) {
      next(error);
    }
  },

  detail: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const document = await regulatoryRepositoryService.getDetail(req.params.documentId);
      res.status(StatusCodes.OK).json(successResponse({ message: "Repository document retrieved successfully", data: document }));
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createRepositoryDocumentSchema.parse(req.body);
      const document = await regulatoryRepositoryService.create(payload, getContext(req));

      req.addAuditEvent?.({
        module: "regulatory-repository",
        action: "repository-document.created",
        entityType: "RegulatoryDocument",
        entityId: document.id,
        metadata: { documentCode: document.documentCode, version: document.version }
      });

      res.status(StatusCodes.CREATED).json(successResponse({ message: "Repository document created successfully", data: document }));
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateRepositoryDocumentSchema.parse(req.body);
      const document = await regulatoryRepositoryService.update(req.params.documentId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "regulatory-repository",
        action: "repository-document.updated",
        entityType: "RegulatoryDocument",
        entityId: document.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Repository document updated successfully", data: document }));
    } catch (error) {
      next(error);
    }
  },

  requestPublish: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = publishRepositorySchema.parse(req.body);
      const request = await regulatoryRepositoryService.requestPublish(req.params.documentId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "regulatory-repository",
        action: "repository-document.publish-requested",
        entityType: "RegulatoryDocumentPublicationRequest",
        entityId: request.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Publish request submitted successfully", data: request }));
    } catch (error) {
      next(error);
    }
  },

  approvePublish: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = reviewRepositorySchema.parse(req.body);
      const document = await regulatoryRepositoryService.approvePublish(req.params.documentId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "regulatory-repository",
        action: "repository-document.published",
        entityType: "RegulatoryDocument",
        entityId: document.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Repository document published successfully", data: document }));
    } catch (error) {
      next(error);
    }
  },

  rejectPublish: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = reviewRepositorySchema.parse(req.body);
      const document = await regulatoryRepositoryService.rejectPublish(req.params.documentId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "regulatory-repository",
        action: "repository-document.publish-rejected",
        entityType: "RegulatoryDocument",
        entityId: document.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Repository document publish request rejected", data: document }));
    } catch (error) {
      next(error);
    }
  },

  versionHistory: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await regulatoryRepositoryService.getVersionHistory(req.params.documentCode);
      res.status(StatusCodes.OK).json(successResponse({ message: "Version history retrieved successfully", data: items }));
    } catch (error) {
      next(error);
    }
  },

  mapChecklist: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = mappingSchema.parse(req.body);
      const mappings = await regulatoryRepositoryService.mapChecklist(req.params.checklistItemId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "regulatory-repository",
        action: "repository-document.checklist-mapped",
        entityType: "ChecklistItem",
        entityId: req.params.checklistItemId,
        metadata: { clauseCount: payload.clauseIds.length }
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Checklist mappings updated successfully", data: mappings }));
    } catch (error) {
      next(error);
    }
  },

  getChecklistMappings: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const mappings = await regulatoryRepositoryService.getChecklistMappings(req.params.checklistItemId);
      res.status(StatusCodes.OK).json(successResponse({ message: "Checklist mappings retrieved successfully", data: mappings }));
    } catch (error) {
      next(error);
    }
  },

  mapObservation: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = mappingSchema.parse(req.body);
      const mappings = await regulatoryRepositoryService.mapObservation(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "regulatory-repository",
        action: "repository-document.observation-mapped",
        entityType: "Observation",
        entityId: req.params.observationId,
        metadata: { clauseCount: payload.clauseIds.length }
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation mappings updated successfully", data: mappings }));
    } catch (error) {
      next(error);
    }
  },

  getObservationMappings: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const mappings = await regulatoryRepositoryService.getObservationMappings(req.params.observationId);
      res.status(StatusCodes.OK).json(successResponse({ message: "Observation mappings retrieved successfully", data: mappings }));
    } catch (error) {
      next(error);
    }
  }
};
