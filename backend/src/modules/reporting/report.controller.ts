import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../../lib/prisma";
import { successResponse } from "../../utils/apiResponse";
import { ReportService } from "./report.service";
import { generateReportSchema, reportHistoryQuerySchema } from "./report.validation";

const reportService = new ReportService(prisma);

function getContext(req: Request) {
  return {
    actorUserId: req.user!.id,
    actorName: req.user?.email ?? req.user!.id,
    actorBranchIds: req.user?.branchIds ?? []
  };
}

export const reportController = {
  catalog: async (_req: Request, res: Response, next: NextFunction) => {
    try {
      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Report catalog retrieved successfully",
          data: reportService.listCatalog()
        })
      );
    } catch (error) {
      next(error);
    }
  },

  history: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = reportHistoryQuerySchema.parse(req.query);
      const result = await reportService.listHistory(query);

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Report history retrieved successfully",
          data: result.items,
          meta: result.pagination
        })
      );
    } catch (error) {
      next(error);
    }
  },

  generate: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = generateReportSchema.parse(req.body);
      const result = await reportService.generate(payload, getContext(req));

      req.addAuditEvent?.({
        module: "reporting",
        action: "report.generated",
        entityType: "ReportRunLog",
        entityId: result.log.id,
        metadata: {
          reportCode: payload.reportCode,
          format: payload.format,
          rowCount: result.log.rowCount
        }
      });

      res.setHeader("Content-Type", result.mimeType);
      res.setHeader("Content-Disposition", `attachment; filename="${result.fileName}"`);
      res.setHeader("x-report-run-id", result.log.id);
      res.status(StatusCodes.OK).send(result.buffer);
    } catch (error) {
      next(error);
    }
  }
};
