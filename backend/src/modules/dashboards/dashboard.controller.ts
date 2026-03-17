import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { DashboardService } from "./dashboard.service";
import { dashboardFilterSchema } from "./dashboard.validation";

const dashboardService = new DashboardService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorPermissionKeys: req.user?.permissions ?? [],
    actorBranchIds: req.user?.branchIds ?? []
  };
}

export const dashboardController = {
  executive: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getExecutiveDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.executive.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Executive dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  },

  internalAudit: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getInternalAuditDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.internal-audit.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Internal audit dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  },

  concurrentAudit: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getConcurrentAuditDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.concurrent-audit.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Concurrent audit dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  },

  edpIs: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getEdpIsDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.edp-is.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "EDP / IS dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  },

  cyberVapt: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getCyberVaptDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.cyber-vapt.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Cyber / VAPT dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  },

  capa: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getCapaDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.capa.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "CAPA dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  },

  branchRisk: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getBranchRiskDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.branch-risk.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Branch risk dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  },

  compliance: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getComplianceDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.compliance.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Compliance dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  },

  auditCommittee: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = dashboardFilterSchema.parse(req.query);
      const data = await dashboardService.getAuditCommitteeDashboard(filters, getContext(req));

      req.addAuditEvent?.({
        module: "dashboards",
        action: "dashboard.audit-committee.viewed",
        entityType: "Dashboard",
        metadata: filters
      });

      res.status(StatusCodes.OK).json(successResponse({ message: "Audit committee dashboard retrieved successfully", data }));
    } catch (error) {
      next(error);
    }
  }
};
