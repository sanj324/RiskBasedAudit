import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { EdpAuditService } from "./edp-audit.service";
import {
  addEdpEvidenceSchema,
  addEdpFindingSchema,
  assignEdpAuditSchema,
  createEdpAuditSchema,
  edpAuditQuerySchema,
  saveEdpResponsesSchema,
  updateEdpAuditSchema,
  updateEdpFindingStatusSchema
} from "./edp-audit.validation";

const edpAuditService = new EdpAuditService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorBranchIds: req.user?.branchIds ?? [],
    hasAllBranchAccess: req.user?.permissions.includes("branch.all") ?? false
  };
}

export const edpAuditController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = edpAuditQuerySchema.parse(req.query);
      const result = await edpAuditService.list(query, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "EDP / IS audits retrieved successfully",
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
      const audit = await edpAuditService.getDetail(req.params.auditId, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "EDP / IS audit retrieved successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createEdpAuditSchema.parse(req.body);
      const audit = await edpAuditService.createFromApprovedPlan(payload, getContext(req));

      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.created",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.CREATED).json(successResponse({ message: "EDP / IS audit created successfully", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  updateDefinition: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateEdpAuditSchema.parse(req.body);
      const audit = await edpAuditService.updateDefinition(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.updated",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "EDP / IS audit updated successfully", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  assign: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = assignEdpAuditSchema.parse(req.body);
      const audit = await edpAuditService.assign(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.assigned",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Assignments updated successfully", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  start: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await edpAuditService.start(req.params.auditId, getContext(req));
      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.started",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "EDP / IS audit started", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  saveResponses: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = saveEdpResponsesSchema.parse(req.body);
      const audit = await edpAuditService.saveResponses(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.responses.saved",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Checklist responses saved successfully", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  addEvidence: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = addEdpEvidenceSchema.parse(req.body);
      const evidence = await edpAuditService.addEvidence(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.evidence.added",
        entityType: "EDPAuditEvidence",
        entityId: evidence.id
      });

      res.status(StatusCodes.CREATED).json(successResponse({ message: "Evidence linked successfully", data: evidence }));
    } catch (error) {
      next(error);
    }
  },

  addFinding: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = addEdpFindingSchema.parse(req.body);
      const finding = await edpAuditService.addFinding(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.finding.created",
        entityType: "EDPAuditFinding",
        entityId: finding.id
      });

      res.status(StatusCodes.CREATED).json(successResponse({ message: "Finding created successfully", data: finding }));
    } catch (error) {
      next(error);
    }
  },

  updateFindingStatus: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateEdpFindingStatusSchema.parse(req.body);
      const finding = await edpAuditService.updateFindingStatus(req.params.auditId, req.params.findingId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.finding.status-updated",
        entityType: "EDPAuditFinding",
        entityId: finding.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Finding status updated successfully", data: finding }));
    } catch (error) {
      next(error);
    }
  },

  submitForReview: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await edpAuditService.submitForReview(req.params.auditId, getContext(req));
      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.submitted-for-review",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "EDP / IS audit submitted for review", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  finalize: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await edpAuditService.finalize(req.params.auditId, getContext(req));
      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.finalized",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "EDP / IS audit finalized", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  issue: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await edpAuditService.issue(req.params.auditId, getContext(req));
      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.issued",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "EDP / IS audit issued", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  close: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await edpAuditService.close(req.params.auditId, getContext(req));
      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.closed",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "EDP / IS audit closed", data: audit }));
    } catch (error) {
      next(error);
    }
  },

  reopen: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await edpAuditService.reopen(req.params.auditId, getContext(req));
      req.addAuditEvent?.({
        module: "edp-audit",
        action: "edp-audit.reopened",
        entityType: "EDPAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "EDP / IS audit reopened", data: audit }));
    } catch (error) {
      next(error);
    }
  }
};
