import type { NextFunction, Request, Response } from "express";
import { randomUUID } from "node:crypto";

export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const headerValue = req.header("x-correlation-id");
  const correlationId = headerValue && headerValue.trim().length > 0 ? headerValue : randomUUID();

  req.context = {
    correlationId,
    requestStartedAt: new Date(),
    auditTrail: []
  };

  res.setHeader("x-correlation-id", correlationId);

  next();
}

