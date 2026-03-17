import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { ApprovalService } from "./approval.service";
import {
  approvalQuerySchema,
  createApprovalRequestSchema,
  decisionSchema,
  escalateSchema
} from "./approval.validation";

const approvalService = new ApprovalService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? []
  };
}

export const approvalController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = approvalQuerySchema.parse(req.query);
      const result = await approvalService.list(query, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Approval requests retrieved successfully",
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
      const request = await approvalService.getDetail(req.params.requestId);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Approval request retrieved successfully",
          data: request
        })
      );
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createApprovalRequestSchema.parse(req.body);
      const request = await approvalService.createRequest(payload, getContext(req));

      req.addAuditEvent?.({
        module: "approvals",
        action: "approval-request.created",
        entityType: "WorkflowApprovalRequest",
        entityId: request.id,
        metadata: { requestCode: request.requestCode, targetEntityType: request.targetEntityType }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Approval request created successfully",
          data: request
        })
      );
    } catch (error) {
      next(error);
    }
  },

  approve: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = decisionSchema.parse(req.body);
      const request = await approvalService.approve(req.params.requestId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "approvals",
        action: "approval-request.approved",
        entityType: "WorkflowApprovalRequest",
        entityId: request.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Approval request approved successfully",
          data: request
        })
      );
    } catch (error) {
      next(error);
    }
  },

  reject: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = decisionSchema.parse(req.body);
      const request = await approvalService.reject(req.params.requestId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "approvals",
        action: "approval-request.rejected",
        entityType: "WorkflowApprovalRequest",
        entityId: request.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Approval request rejected successfully",
          data: request
        })
      );
    } catch (error) {
      next(error);
    }
  },

  escalate: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = escalateSchema.parse(req.body);
      const request = await approvalService.escalate(req.params.requestId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "approvals",
        action: "approval-request.escalated",
        entityType: "WorkflowApprovalRequest",
        entityId: request.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Approval request escalated successfully",
          data: request
        })
      );
    } catch (error) {
      next(error);
    }
  }
};
