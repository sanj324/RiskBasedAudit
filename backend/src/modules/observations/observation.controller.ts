import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { ObservationService } from "./observation.service";
import {
  managementResponseSchema,
  observationQuerySchema,
  observationUpsertSchema,
  reviewerRemarksSchema,
  transitionRemarksSchema,
  updateObservationSchema
} from "./observation.validation";

const observationService = new ObservationService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? [],
    actorBranchIds: req.user?.branchIds ?? [],
    hasAllBranchAccess: req.user?.permissions.includes("branch.all") ?? false
  };
}

export const observationController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = observationQuerySchema.parse(req.query);
      const result = await observationService.list(query, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Observations retrieved successfully",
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
      const observation = await observationService.getDetail(req.params.observationId, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Observation retrieved successfully",
          data: observation
        })
      );
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = observationUpsertSchema.parse(req.body);
      const observation = await observationService.create(payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.created",
        entityType: "Observation",
        entityId: observation.id,
        metadata: { observationNo: observation.observationNo, linkedBranchId: observation.linkedBranchId }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Observation created successfully",
          data: observation
        })
      );
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateObservationSchema.parse(req.body);
      const observation = await observationService.update(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.updated",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Observation updated successfully",
          data: observation
        })
      );
    } catch (error) {
      next(error);
    }
  },

  addReviewerRemarks: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = reviewerRemarksSchema.parse(req.body);
      const observation = await observationService.addReviewerRemarks(
        req.params.observationId,
        payload,
        getContext(req)
      );

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.reviewer-remarks.updated",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Reviewer remarks updated successfully",
          data: observation
        })
      );
    } catch (error) {
      next(error);
    }
  },

  review: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.submitReview(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.reviewed",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation reviewed successfully", data: observation }));
    } catch (error) {
      next(error);
    }
  },

  approve: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.approve(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.approved",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation approved successfully", data: observation }));
    } catch (error) {
      next(error);
    }
  },

  issue: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.issue(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.issued",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation issued successfully", data: observation }));
    } catch (error) {
      next(error);
    }
  },

  respond: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = managementResponseSchema.parse(req.body);
      const observation = await observationService.recordManagementResponse(
        req.params.observationId,
        payload,
        getContext(req)
      );

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.management-response.recorded",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Management response recorded successfully",
          data: observation
        })
      );
    } catch (error) {
      next(error);
    }
  },

  accept: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.accept(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.accepted",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation accepted successfully", data: observation }));
    } catch (error) {
      next(error);
    }
  },

  startCapa: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.startCapa(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.capa-started",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation moved to CAPA in progress", data: observation }));
    } catch (error) {
      next(error);
    }
  },

  submitClosure: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.submitClosure(
        req.params.observationId,
        payload,
        getContext(req)
      );

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.closure-submitted",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Closure submitted successfully", data: observation }));
    } catch (error) {
      next(error);
    }
  },

  verify: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.verify(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.verified",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation verified successfully", data: observation }));
    } catch (error) {
      next(error);
    }
  },

  close: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.close(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.closed",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation closed successfully", data: observation }));
    } catch (error) {
      next(error);
    }
  },

  reopen: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = transitionRemarksSchema.parse(req.body);
      const observation = await observationService.reopen(req.params.observationId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "observations",
        action: "observation.reopened",
        entityType: "Observation",
        entityId: observation.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Observation reopened successfully", data: observation }));
    } catch (error) {
      next(error);
    }
  }
};
