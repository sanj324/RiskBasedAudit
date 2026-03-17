import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ZodError } from "zod";

import { logger } from "../lib/logger";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/appError";
import { errorResponse } from "../utils/apiResponse";

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const correlationId = req.context?.correlationId ?? "unknown";

  if (error instanceof ZodError) {
    void prisma.systemLogEntry.create({
      data: {
        level: "WARN",
        eventType: "VALIDATION_ERROR",
        message: "Validation failed",
        details: error.issues,
        userId: req.user?.id ?? null,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"] ?? null,
        correlationId,
        path: req.originalUrl,
        method: req.method
      }
    });
    res.status(StatusCodes.BAD_REQUEST).json(
      errorResponse({
        message: "Validation failed",
        code: "VALIDATION_ERROR",
        details: error.issues,
        correlationId
      })
    );
    return;
  }

  if (error instanceof AppError) {
    void prisma.systemLogEntry.create({
      data: {
        level: error.statusCode >= 500 ? "ERROR" : "WARN",
        eventType: error.code,
        message: error.message,
        details: error.details as object | undefined,
        userId: req.user?.id ?? null,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"] ?? null,
        correlationId,
        path: req.originalUrl,
        method: req.method
      }
    });
    res.status(error.statusCode).json(
      errorResponse({
        message: error.message,
        code: error.code,
        details: error.details,
        correlationId
      })
    );
    return;
  }

  logger.error(
    {
      err: error,
      correlationId,
      path: req.originalUrl,
      method: req.method
    },
    "Unhandled application error"
  );

  void prisma.systemLogEntry.create({
    data: {
      level: "ERROR",
      eventType: "INTERNAL_SERVER_ERROR",
      message: "Unhandled application error",
      details: { path: req.originalUrl, method: req.method },
      userId: req.user?.id ?? null,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"] ?? null,
      correlationId,
      path: req.originalUrl,
      method: req.method
    }
  });

  res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(
    errorResponse({
      message: "Internal server error",
      code: "INTERNAL_SERVER_ERROR",
      correlationId
    })
  );
}
