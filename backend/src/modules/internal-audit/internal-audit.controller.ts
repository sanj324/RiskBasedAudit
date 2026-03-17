import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { InternalAuditService } from "./internal-audit.service";
import {
  assignInternalAuditSchema,
  clarificationSchema,
  closeIssueSchema,
  createInternalAuditSchema,
  internalAuditQuerySchema,
  issueDraftSchema,
  managementResponseSchema,
  reviewerNoteSchema,
  sampleTestSchema,
  saveChecklistResponsesSchema,
  updateInternalAuditSchema,
  workingPaperSchema
} from "./internal-audit.validation";

const internalAuditService = new InternalAuditService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? [],
    actorBranchIds: req.user?.branchIds ?? [],
    hasAllBranchAccess: req.user?.permissions.includes("branch.all") ?? false
  };
}

export const internalAuditController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = internalAuditQuerySchema.parse(req.query);
      const result = await internalAuditService.list(query, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audits retrieved successfully",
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
      const audit = await internalAuditService.getDetail(req.params.auditId, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audit retrieved successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createInternalAuditSchema.parse(req.body);
      const audit = await internalAuditService.createFromApprovedPlan(payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.created",
        entityType: "InternalAuditExecution",
        entityId: audit.id,
        metadata: { annualPlanItemId: payload.annualPlanItemId, auditNo: audit.auditNo }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Internal audit created successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  updateDefinition: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateInternalAuditSchema.parse(req.body);
      const audit = await internalAuditService.updateDefinition(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.updated",
        entityType: "InternalAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audit definition updated successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  assign: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = assignInternalAuditSchema.parse(req.body);
      const audit = await internalAuditService.assign(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.assigned",
        entityType: "InternalAuditExecution",
        entityId: audit.id,
        metadata: { assignmentCount: payload.assignments.length }
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Audit assignments updated successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  start: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await internalAuditService.start(req.params.auditId, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.started",
        entityType: "InternalAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audit fieldwork started",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  saveChecklistResponses: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = saveChecklistResponsesSchema.parse(req.body);
      const audit = await internalAuditService.saveChecklistResponses(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.checklist-responses.saved",
        entityType: "InternalAuditExecution",
        entityId: audit.id,
        metadata: { responseCount: payload.responses.length }
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Checklist responses saved successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  addWorkingPaper: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = workingPaperSchema.parse(req.body);
      const workingPaper = await internalAuditService.addWorkingPaper(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.working-paper.created",
        entityType: "InternalAuditWorkingPaper",
        entityId: workingPaper.id
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Working paper note added successfully",
          data: workingPaper
        })
      );
    } catch (error) {
      next(error);
    }
  },

  addSampleTest: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = sampleTestSchema.parse(req.body);
      const sampleTest = await internalAuditService.addSampleTest(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.sample-test.created",
        entityType: "InternalAuditSampleTest",
        entityId: sampleTest.id
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Sample testing note added successfully",
          data: sampleTest
        })
      );
    } catch (error) {
      next(error);
    }
  },

  createIssue: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = issueDraftSchema.parse(req.body);
      const issue = await internalAuditService.createIssue(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.issue.created",
        entityType: "InternalAuditIssue",
        entityId: issue.id,
        metadata: { paraNumber: issue.paraNumber }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Audit issue drafted successfully",
          data: issue
        })
      );
    } catch (error) {
      next(error);
    }
  },

  addReviewerNote: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = reviewerNoteSchema.parse(req.body);
      const note = await internalAuditService.addReviewerNote(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.reviewer-note.created",
        entityType: "InternalAuditReviewerNote",
        entityId: note.id
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Reviewer note added successfully",
          data: note
        })
      );
    } catch (error) {
      next(error);
    }
  },

  submitForReview: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await internalAuditService.submitForReview(req.params.auditId, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.submitted-for-review",
        entityType: "InternalAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audit submitted for review",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  requestClarification: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = clarificationSchema.parse(req.body);
      const audit = await internalAuditService.requestClarification(req.params.auditId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.clarification-requested",
        entityType: "InternalAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Clarification requested successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  finalize: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await internalAuditService.finalize(req.params.auditId, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.finalized",
        entityType: "InternalAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audit finalized successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  issueReport: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await internalAuditService.issueReport(req.params.auditId, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.issued",
        entityType: "InternalAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audit issued successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  recordManagementResponse: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = managementResponseSchema.parse(req.body);
      const audit = await internalAuditService.recordManagementResponse(
        req.params.auditId,
        req.params.issueId,
        payload,
        getContext(req)
      );

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.management-response.recorded",
        entityType: "InternalAuditIssue",
        entityId: req.params.issueId
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Management response recorded successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  openCapa: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await internalAuditService.openCapa(req.params.auditId, req.params.issueId, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.capa-opened",
        entityType: "InternalAuditIssue",
        entityId: req.params.issueId
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Issue moved to CAPA open",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  closeIssue: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = closeIssueSchema.parse(req.body);
      const audit = await internalAuditService.closeIssue(req.params.auditId, req.params.issueId, payload, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.issue.closed",
        entityType: "InternalAuditIssue",
        entityId: req.params.issueId
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Audit issue closed successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  closeAudit: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await internalAuditService.closeAudit(req.params.auditId, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.closed",
        entityType: "InternalAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audit closed successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  reopenAudit: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audit = await internalAuditService.reopenAudit(req.params.auditId, getContext(req));

      req.addAuditEvent?.({
        module: "internal-audit",
        action: "internal-audit.reopened",
        entityType: "InternalAuditExecution",
        entityId: audit.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Internal audit reopened successfully",
          data: audit
        })
      );
    } catch (error) {
      next(error);
    }
  }
};
