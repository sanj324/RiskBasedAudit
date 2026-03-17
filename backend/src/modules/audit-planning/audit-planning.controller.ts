import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import {
  annualPlanQuerySchema,
  auditUniverseQuerySchema,
  createAuditableUnitSchema,
  createAnnualPlanSchema,
  generateAnnualPlanSchema,
  reviewPlanSchema,
  riskAssessmentSchema,
  updateAnnualPlanSchema
} from "./audit-planning.validation";
import { AuditPlanningService } from "./audit-planning.service";

const auditPlanningService = new AuditPlanningService(prisma);

function getAccessContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? []
  };
}

export const auditPlanningController = {
  listAuditUniverse: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = auditUniverseQuerySchema.parse(req.query);
      const result = await auditPlanningService.listAuditUniverse(query);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Audit universe retrieved successfully",
          data: result.items,
          meta: result.pagination
        })
      );
    } catch (error) {
      next(error);
    }
  },

  createAuditableUnit: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createAuditableUnitSchema.parse(req.body);
      const unit = await auditPlanningService.createAuditableUnit(payload);

      req.addAuditEvent?.({
        module: "audit-planning",
        action: "audit-universe.created",
        entityType: "AuditableUnit",
        entityId: unit.id,
        metadata: { code: unit.code }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Auditable unit created successfully",
          data: unit
        })
      );
    } catch (error) {
      next(error);
    }
  },

  createRiskAssessment: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = riskAssessmentSchema.parse(req.body);
      const assessment = await auditPlanningService.createRiskAssessment(payload, req.user!.id);

      req.addAuditEvent?.({
        module: "audit-planning",
        action: "risk-assessment.created",
        entityType: "BranchRiskAssessment",
        entityId: assessment.id,
        metadata: {
          branchId: assessment.branchId,
          auditableUnitId: assessment.auditableUnitId
        }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Risk assessment created successfully",
          data: assessment
        })
      );
    } catch (error) {
      next(error);
    }
  },

  listRiskAssessments: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const planYear =
        typeof req.query.planYear === "string" ? Number(req.query.planYear) : undefined;
      const assessments = await auditPlanningService.listRiskAssessments(planYear);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Risk assessments retrieved successfully",
          data: assessments
        })
      );
    } catch (error) {
      next(error);
    }
  },

  listAnnualPlans: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = annualPlanQuerySchema.parse(req.query);
      const result = await auditPlanningService.listAnnualPlans(query);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Annual audit plans retrieved successfully",
          data: result.items,
          meta: result.pagination
        })
      );
    } catch (error) {
      next(error);
    }
  },

  getAnnualPlan: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const plan = await auditPlanningService.getAnnualPlan(req.params.planId);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Annual audit plan retrieved successfully",
          data: plan
        })
      );
    } catch (error) {
      next(error);
    }
  },

  createAnnualPlan: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createAnnualPlanSchema.parse(req.body);
      const plan = await auditPlanningService.createAnnualPlan(payload, getAccessContext(req));

      req.addAuditEvent?.({
        module: "audit-planning",
        action: "annual-plan.created",
        entityType: "AnnualAuditPlan",
        entityId: plan.id,
        metadata: { code: plan.code }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Annual audit plan created successfully",
          data: plan
        })
      );
    } catch (error) {
      next(error);
    }
  },

  generateAnnualPlan: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = generateAnnualPlanSchema.parse(req.body);
      const plan = await auditPlanningService.generateAnnualPlan(payload, getAccessContext(req));

      req.addAuditEvent?.({
        module: "audit-planning",
        action: "annual-plan.generated",
        entityType: "AnnualAuditPlan",
        entityId: plan.id,
        metadata: { code: plan.code }
      });

      res.status(StatusCodes.CREATED).json(
        successResponse({
          message: "Annual audit plan generated successfully",
          data: plan
        })
      );
    } catch (error) {
      next(error);
    }
  },

  updateAnnualPlan: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateAnnualPlanSchema.parse(req.body);
      const plan = await auditPlanningService.updateAnnualPlan(req.params.planId, payload);

      req.addAuditEvent?.({
        module: "audit-planning",
        action: "annual-plan.updated",
        entityType: "AnnualAuditPlan",
        entityId: plan.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Annual audit plan updated successfully",
          data: plan
        })
      );
    } catch (error) {
      next(error);
    }
  },

  submitAnnualPlan: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const plan = await auditPlanningService.submitPlan(req.params.planId, getAccessContext(req));

      req.addAuditEvent?.({
        module: "audit-planning",
        action: "annual-plan.submitted",
        entityType: "AnnualAuditPlan",
        entityId: plan.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Annual audit plan submitted successfully",
          data: plan
        })
      );
    } catch (error) {
      next(error);
    }
  },

  approveAnnualPlan: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = reviewPlanSchema.parse(req.body);
      const plan = await auditPlanningService.approvePlan(
        req.params.planId,
        payload.reviewRemarks,
        getAccessContext(req)
      );

      req.addAuditEvent?.({
        module: "audit-planning",
        action: "annual-plan.approved",
        entityType: "AnnualAuditPlan",
        entityId: plan.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Annual audit plan approved successfully",
          data: plan
        })
      );
    } catch (error) {
      next(error);
    }
  },

  rejectAnnualPlan: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = reviewPlanSchema.parse(req.body);
      const plan = await auditPlanningService.rejectPlan(
        req.params.planId,
        payload.reviewRemarks,
        getAccessContext(req)
      );

      req.addAuditEvent?.({
        module: "audit-planning",
        action: "annual-plan.rejected",
        entityType: "AnnualAuditPlan",
        entityId: plan.id
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Annual audit plan rejected successfully",
          data: plan
        })
      );
    } catch (error) {
      next(error);
    }
  },

  dashboard: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const planYear =
        typeof req.query.planYear === "string" ? Number(req.query.planYear) : undefined;
      const dashboard = await auditPlanningService.getPlanningDashboard(planYear);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Planning dashboard retrieved successfully",
          data: dashboard
        })
      );
    } catch (error) {
      next(error);
    }
  }
};
