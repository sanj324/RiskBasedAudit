import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import {
  checklistQuerySchema,
  createChecklistSchema,
  publishChecklistSchema,
  reviewChecklistPublishSchema,
  updateChecklistSchema
} from "./checklist.validation";
import { ChecklistService } from "./checklist.service";

const checklistService = new ChecklistService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? []
  };
}

export const checklistController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = checklistQuerySchema.parse(req.query);
      const result = await checklistService.list(query);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Checklists retrieved successfully",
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
      const checklist = await checklistService.getDetail(req.params.checklistId);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Checklist retrieved successfully",
          data: checklist
        })
      );
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createChecklistSchema.parse(req.body);
      const checklist = await checklistService.create(payload, getContext(req));

      req.addAuditEvent?.({
        module: "checklists",
        action: "checklist.created",
        entityType: "ChecklistMaster",
        entityId: checklist.id,
        metadata: { checklistCode: checklist.checklistCode, version: checklist.version }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Checklist created successfully",
          data: checklist
        })
      );
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateChecklistSchema.parse(req.body);
      const checklist = await checklistService.update(req.params.checklistId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "checklists",
        action: "checklist.updated",
        entityType: "ChecklistMaster",
        entityId: checklist.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Checklist updated successfully",
          data: checklist
        })
      );
    } catch (error) {
      next(error);
    }
  },

  requestPublish: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = publishChecklistSchema.parse(req.body);
      const request = await checklistService.requestPublish(req.params.checklistId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "checklists",
        action: "checklist.publish.requested",
        entityType: "ChecklistPublicationRequest",
        entityId: request.id,
        metadata: { checklistId: req.params.checklistId }
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Checklist publish submitted for approval",
          data: request
        })
      );
    } catch (error) {
      next(error);
    }
  },

  approvePublish: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = reviewChecklistPublishSchema.parse(req.body);
      const checklist = await checklistService.approvePublish(req.params.checklistId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "checklists",
        action: "checklist.publish.approved",
        entityType: "ChecklistMaster",
        entityId: checklist.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Checklist published successfully",
          data: checklist
        })
      );
    } catch (error) {
      next(error);
    }
  },

  rejectPublish: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = reviewChecklistPublishSchema.parse(req.body);
      const checklist = await checklistService.rejectPublish(req.params.checklistId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "checklists",
        action: "checklist.publish.rejected",
        entityType: "ChecklistMaster",
        entityId: checklist.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Checklist publish request rejected",
          data: checklist
        })
      );
    } catch (error) {
      next(error);
    }
  },

  versionHistory: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const versions = await checklistService.getVersionHistory(req.params.checklistCode);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Checklist version history retrieved successfully",
          data: versions
        })
      );
    } catch (error) {
      next(error);
    }
  }
};
