import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { CapaService } from "./capa.service";
import {
  capaQuerySchema,
  closeCapaSchema,
  closureSubmissionSchema,
  createCapaSchema,
  extensionApprovalSchema,
  extensionRequestSchema,
  progressUpdateSchema,
  updateCapaSchema,
  validationSchema
} from "./capa.validation";

const capaService = new CapaService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? [],
    actorBranchIds: req.user?.branchIds ?? [],
    hasAllBranchAccess: req.user?.permissions.includes("branch.all") ?? false
  };
}

export const capaController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = capaQuerySchema.parse(req.query);
      const result = await capaService.list(query, getContext(req));
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA records retrieved successfully", data: result.items, meta: result.pagination }));
    } catch (error) {
      next(error);
    }
  },

  detail: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const capa = await capaService.getDetail(req.params.capaId, getContext(req));
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA retrieved successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createCapaSchema.parse(req.body);
      const capa = await capaService.createFromObservation(payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.created", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.CREATED).json(successResponse({ message: "CAPA created successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateCapaSchema.parse(req.body);
      const capa = await capaService.update(req.params.capaId, payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.updated", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA updated successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  progress: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = progressUpdateSchema.parse(req.body);
      const capa = await capaService.addProgressUpdate(req.params.capaId, payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.progress.updated", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA progress updated successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  requestExtension: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = extensionRequestSchema.parse(req.body);
      const capa = await capaService.requestExtension(req.params.capaId, payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.extension.requested", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "Extension requested successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  approveExtension: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = extensionApprovalSchema.parse(req.body);
      const capa = await capaService.approveExtension(req.params.capaId, req.params.requestId, payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.extension.reviewed", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "Extension decision recorded successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  submitClosure: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = closureSubmissionSchema.parse(req.body);
      const capa = await capaService.submitClosure(req.params.capaId, payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.closure.submitted", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA closure submitted successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  validateClosure: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = validationSchema.parse(req.body);
      const capa = await capaService.validateClosure(req.params.capaId, payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.validated", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA validated successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  close: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = closeCapaSchema.parse(req.body);
      const capa = await capaService.close(req.params.capaId, payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.closed", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA closed successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  reopen: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = closeCapaSchema.parse(req.body);
      const capa = await capaService.reopen(req.params.capaId, payload, getContext(req));
      req.addAuditEvent?.({ module: "capa", action: "capa.reopened", entityType: "Capa", entityId: capa.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA reopened successfully", data: capa }));
    } catch (error) {
      next(error);
    }
  },

  dashboard: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const branchId = typeof req.query.branchId === "string" ? req.query.branchId : undefined;
      const data = await capaService.getDashboard(getContext(req), branchId);
      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  }
};
