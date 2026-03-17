import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { CyberVaptService } from "./cyber-vapt.service";
import {
  closeVulnerabilitySchema,
  createCyberAssetSchema,
  createVulnerabilitySchema,
  cyberAssetQuerySchema,
  cyberDashboardQuerySchema,
  retestSchema,
  updateVulnerabilitySchema,
  vulnerabilityQuerySchema
} from "./cyber-vapt.validation";

const cyberVaptService = new CyberVaptService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorBranchIds: req.user?.branchIds ?? [],
    hasAllBranchAccess: req.user?.permissions.includes("branch.all") ?? false
  };
}

export const cyberVaptController = {
  dashboard: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = cyberDashboardQuerySchema.parse(req.query);
      const result = await cyberVaptService.dashboard(query, getContext(req));
      res.status(StatusCodes.OK).json(successResponse({ message: "Cyber dashboard retrieved successfully", data: result }));
    } catch (error) {
      next(error);
    }
  },

  listAssets: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = cyberAssetQuerySchema.parse(req.query);
      const result = await cyberVaptService.listAssets(query, getContext(req));
      res.status(StatusCodes.OK).json(successResponse({ message: "Cyber assets retrieved successfully", data: result.items, meta: result.pagination }));
    } catch (error) {
      next(error);
    }
  },

  createAsset: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createCyberAssetSchema.parse(req.body);
      const asset = await cyberVaptService.createAsset(payload, getContext(req));
      req.addAuditEvent?.({ module: "cyber-vapt", action: "asset.created", entityType: "CyberAsset", entityId: asset.id });
      res.status(StatusCodes.CREATED).json(successResponse({ message: "Cyber asset created successfully", data: asset }));
    } catch (error) {
      next(error);
    }
  },

  listVulnerabilities: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = vulnerabilityQuerySchema.parse(req.query);
      const result = await cyberVaptService.listVulnerabilities(query, getContext(req));
      res.status(StatusCodes.OK).json(successResponse({ message: "Vulnerabilities retrieved successfully", data: result.items, meta: result.pagination }));
    } catch (error) {
      next(error);
    }
  },

  detail: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const vulnerability = await cyberVaptService.getVulnerability(req.params.vulnerabilityId, getContext(req));
      res.status(StatusCodes.OK).json(successResponse({ message: "Vulnerability retrieved successfully", data: vulnerability }));
    } catch (error) {
      next(error);
    }
  },

  createVulnerability: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = createVulnerabilitySchema.parse(req.body);
      const vulnerability = await cyberVaptService.createVulnerability(payload, getContext(req));
      req.addAuditEvent?.({ module: "cyber-vapt", action: "vulnerability.created", entityType: "CyberVulnerability", entityId: vulnerability.id });
      res.status(StatusCodes.CREATED).json(successResponse({ message: "Vulnerability created successfully", data: vulnerability }));
    } catch (error) {
      next(error);
    }
  },

  updateVulnerability: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = updateVulnerabilitySchema.parse(req.body);
      const vulnerability = await cyberVaptService.updateVulnerability(req.params.vulnerabilityId, payload, getContext(req));
      req.addAuditEvent?.({ module: "cyber-vapt", action: "vulnerability.updated", entityType: "CyberVulnerability", entityId: vulnerability.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "Vulnerability updated successfully", data: vulnerability }));
    } catch (error) {
      next(error);
    }
  },

  retest: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = retestSchema.parse(req.body);
      const retest = await cyberVaptService.retest(req.params.vulnerabilityId, payload, getContext(req));
      req.addAuditEvent?.({ module: "cyber-vapt", action: "vulnerability.retested", entityType: "CyberVulnerabilityRetest", entityId: retest.id });
      res.status(StatusCodes.CREATED).json(successResponse({ message: "Retest recorded successfully", data: retest }));
    } catch (error) {
      next(error);
    }
  },

  close: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = closeVulnerabilitySchema.parse(req.body);
      const vulnerability = await cyberVaptService.close(req.params.vulnerabilityId, payload, getContext(req));
      req.addAuditEvent?.({ module: "cyber-vapt", action: "vulnerability.closed", entityType: "CyberVulnerability", entityId: vulnerability.id });
      res.status(StatusCodes.OK).json(successResponse({ message: "Vulnerability closed successfully", data: vulnerability }));
    } catch (error) {
      next(error);
    }
  }
};
