import type { NextFunction, Request, Response } from "express";

import { logger } from "../lib/logger";
import { prisma } from "../lib/prisma";

export type AuditTrailEvent = {
  module: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
  timestamp: string;
  success?: boolean;
};

export function auditTrailMiddleware(req: Request, res: Response, next: NextFunction): void {
  req.addAuditEvent = (event) => {
    req.context?.auditTrail.push({
      ...event,
      timestamp: new Date().toISOString()
    });
  };

  res.on("finish", () => {
    const auditTrail = req.context?.auditTrail ?? [];

    if (auditTrail.length > 0) {
      void prisma.auditLog.createMany({
        data: auditTrail.map((event) => ({
          userId: req.user?.id ?? null,
          role: req.user?.roles?.[0] ?? null,
          action: event.action,
          entityType: event.entityType,
          entityId: event.entityId ?? null,
          oldValue: event.oldValue ?? undefined,
          newValue: event.newValue ?? undefined,
          metadata: event.metadata ?? undefined,
          ipAddress: req.ip,
          userAgent: req.headers["user-agent"] ?? null,
          branchContext: req.user?.branchIds ?? [],
          success: event.success ?? res.statusCode < 400,
          timestamp: new Date(event.timestamp),
          correlationId: req.context?.correlationId ?? null,
          module: event.module ?? null
        }))
      }).catch((error) => {
        logger.error({ err: error, correlationId: req.context?.correlationId }, "Failed to persist audit log entries");
      });
    }

    logger.info(
      {
        correlationId: req.context?.correlationId,
        actorId: req.user?.id ?? null,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        branchIds: req.user?.branchIds ?? [],
        auditTrail
      },
      "Request completed"
    );
  });

  next();
}
