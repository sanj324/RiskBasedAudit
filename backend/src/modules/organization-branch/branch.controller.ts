import type { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import {
  branchQuerySchema,
  changeRequestReviewSchema,
  createBranchSchema,
  updateBranchSchema
} from "./branch.validation";
import { BranchService } from "./branch.service";

const branchService = new BranchService(prisma);

function getAccessContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorBranchIds: req.user?.branchIds ?? [],
    actorPermissionKeys: req.user?.permissions ?? []
  };
}

export const branchController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = branchQuerySchema.parse(req.query);
      const result = await branchService.listBranches(query, getAccessContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Branches retrieved successfully",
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
      const branch = await branchService.getBranchDetail(req.params.branchId, getAccessContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Branch detail retrieved successfully",
          data: branch
        })
      );
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createBranchSchema.parse(req.body);
      const changeRequest = await branchService.createBranch(payload, getAccessContext(req));

      req.addAuditEvent?.({
        module: "organization-branch",
        action: "branch.create.requested",
        entityType: "BranchChangeRequest",
        entityId: changeRequest.id,
        metadata: {
          branchCode: payload.branchCode
        }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Branch creation submitted for approval",
          data: changeRequest
        })
      );
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateBranchSchema.parse(req.body);
      const result = await branchService.updateBranch(req.params.branchId, payload, getAccessContext(req));

      req.addAuditEvent?.({
        module: "organization-branch",
        action: result.mode === "maker-checker" ? "branch.update.requested" : "branch.updated",
        entityType: result.mode === "maker-checker" ? "BranchChangeRequest" : "Branch",
        entityId: result.mode === "maker-checker" ? result.changeRequest.id : result.branch.id,
        metadata: {
          branchId: req.params.branchId
        }
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message:
            result.mode === "maker-checker"
              ? "Sensitive branch change submitted for approval"
              : "Branch updated successfully",
          data: result.mode === "maker-checker" ? result.changeRequest : result.branch
        })
      );
    } catch (error) {
      next(error);
    }
  },

  hierarchy: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId =
        typeof req.query.organizationId === "string" ? req.query.organizationId : undefined;
      const hierarchy = await branchService.getHierarchy(organizationId);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Organization hierarchy retrieved successfully",
          data: hierarchy
        })
      );
    } catch (error) {
      next(error);
    }
  },

  pendingRequests: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const requests = await branchService.listPendingChangeRequests(getAccessContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Pending branch change requests retrieved successfully",
          data: requests
        })
      );
    } catch (error) {
      next(error);
    }
  },

  approveChange: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = changeRequestReviewSchema.parse(req.body);
      const result = await branchService.approveChangeRequest(
        req.params.requestId,
        payload.reviewRemarks,
        getAccessContext(req)
      );

      req.addAuditEvent?.({
        module: "organization-branch",
        action: "branch.change.approved",
        entityType: "BranchChangeRequest",
        entityId: req.params.requestId,
        metadata: {
          branchId: result.branch?.id ?? null
        }
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Branch change request approved successfully",
          data: result
        })
      );
    } catch (error) {
      next(error);
    }
  },

  rejectChange: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = changeRequestReviewSchema.parse(req.body);
      const result = await branchService.rejectChangeRequest(
        req.params.requestId,
        payload.reviewRemarks,
        getAccessContext(req)
      );

      req.addAuditEvent?.({
        module: "organization-branch",
        action: "branch.change.rejected",
        entityType: "BranchChangeRequest",
        entityId: req.params.requestId
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Branch change request rejected successfully",
          data: result
        })
      );
    } catch (error) {
      next(error);
    }
  }
};
