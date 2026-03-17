import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";

import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { errorResponse } from "../utils/apiResponse";

type AccessTokenPayload = JwtPayload & {
  sub: string;
  email?: string;
  roles?: string[];
  permissions?: string[];
  branchIds?: string[];
};

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authorizationHeader = req.headers.authorization;

  if (!authorizationHeader?.startsWith("Bearer ")) {
    req.addAuditEvent?.({
      module: "auth",
      action: "auth.login.failed",
      entityType: "Authentication",
      metadata: { reason: "missing_authorization_header" },
      success: false
    });
    void prisma.systemLogEntry.create({
      data: {
        level: "WARN",
        eventType: "AUTH_MISSING_HEADER",
        message: "Missing or invalid authorization header",
        userId: null,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"] ?? null,
        correlationId: req.context?.correlationId ?? null,
        path: req.originalUrl,
        method: req.method
      }
    });
    res.status(StatusCodes.UNAUTHORIZED).json(
      errorResponse({
        message: "Missing or invalid authorization header",
        code: "UNAUTHORIZED",
        correlationId: req.context?.correlationId
      })
    );
    return;
  }

  const token = authorizationHeader.slice("Bearer ".length).trim();

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;

    req.user = {
      id: payload.sub,
      email: payload.email ?? null,
      roles: payload.roles ?? [],
      permissions: payload.permissions ?? [],
      branchIds: payload.branchIds ?? []
    };

    next();
  } catch {
    req.addAuditEvent?.({
      module: "auth",
      action: "auth.login.failed",
      entityType: "Authentication",
      metadata: { reason: "invalid_or_expired_token" },
      success: false
    });
    void prisma.systemLogEntry.create({
      data: {
        level: "WARN",
        eventType: "AUTH_INVALID_TOKEN",
        message: "Invalid or expired access token",
        userId: null,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"] ?? null,
        correlationId: req.context?.correlationId ?? null,
        path: req.originalUrl,
        method: req.method
      }
    });
    res.status(StatusCodes.UNAUTHORIZED).json(
      errorResponse({
        message: "Invalid or expired access token",
        code: "INVALID_TOKEN",
        correlationId: req.context?.correlationId
      })
    );
  }
}
