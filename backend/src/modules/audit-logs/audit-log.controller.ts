import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { AuditLogService } from "./audit-log.service";

const auditLogService = new AuditLogService(prisma);

const auditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  userId: z.string().trim().optional(),
  action: z.string().trim().optional(),
  entityType: z.string().trim().optional(),
  entityId: z.string().trim().optional(),
  success: z.enum(["true", "false"]).optional(),
  branchId: z.string().trim().optional(),
  fromDate: z.string().trim().optional(),
  toDate: z.string().trim().optional()
});

function getContext(req: Request) {
  return {
    actorPermissionKeys: req.user?.permissions ?? [],
    actorBranchIds: req.user?.branchIds ?? []
  };
}

export const auditLogController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = auditLogQuerySchema.parse(req.query);
      const result = await auditLogService.list(query, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Audit logs retrieved successfully",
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
      const item = await auditLogService.detail(req.params.auditLogId, getContext(req));

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Audit log detail retrieved successfully",
          data: item
        })
      );
    } catch (error) {
      next(error);
    }
  },

  systemLogs: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = auditLogQuerySchema.parse(req.query);
      const result = await auditLogService.listSystemLogs(query);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "System logs retrieved successfully",
          data: result.items,
          meta: result.pagination
        })
      );
    } catch (error) {
      next(error);
    }
  }
};
