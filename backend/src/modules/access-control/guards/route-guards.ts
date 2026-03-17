import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { errorResponse } from "../../../utils/apiResponse";
import {
  assertBranchAccess,
  assertMakerCheckerSeparation,
  assertPermissions
} from "../utils/access-control";

export function requirePermissions(requiredPermissions: string | string[]) {
  const permissionList = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];

  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      assertPermissions(
        {
          userId: req.user?.id ?? "",
          permissions: req.user?.permissions ?? [],
          branchIds: req.user?.branchIds ?? []
        },
        permissionList
      );

      next();
    } catch (error) {
      if (error instanceof Error && "statusCode" in error && "code" in error) {
        const appError = error as {
          message: string;
          statusCode: number;
          code: string;
          details?: unknown;
        };

        res.status(appError.statusCode).json(
          errorResponse({
            message: appError.message,
            code: appError.code,
            details: appError.details,
            correlationId: req.context?.correlationId
          })
        );
        return;
      }

      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(
        errorResponse({
          message: "Authorization guard failed",
          code: "AUTHORIZATION_GUARD_ERROR",
          correlationId: req.context?.correlationId
        })
      );
    }
  };
}

export function requireBranchAccess(getBranchId: (req: Request) => string | undefined) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestedBranchId = getBranchId(req);

    if (!requestedBranchId) {
      res.status(StatusCodes.BAD_REQUEST).json(
        errorResponse({
          message: "Requested branch id was not provided",
          code: "BRANCH_SCOPE_MISSING",
          correlationId: req.context?.correlationId
        })
      );
      return;
    }

    try {
      assertBranchAccess(
        {
          userId: req.user?.id ?? "",
          permissions: req.user?.permissions ?? [],
          branchIds: req.user?.branchIds ?? []
        },
        requestedBranchId,
        req.user?.permissions.includes("branch.all") ?? false
      );

      next();
    } catch (error) {
      if (error instanceof Error && "statusCode" in error && "code" in error) {
        const appError = error as {
          message: string;
          statusCode: number;
          code: string;
          details?: unknown;
        };

        res.status(appError.statusCode).json(
          errorResponse({
            message: appError.message,
            code: appError.code,
            details: appError.details,
            correlationId: req.context?.correlationId
          })
        );
        return;
      }

      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(
        errorResponse({
          message: "Branch guard failed",
          code: "BRANCH_GUARD_ERROR",
          correlationId: req.context?.correlationId
        })
      );
    }
  };
}

export function requireMakerCheckerSeparation(getMakerUserId: (req: Request) => string | undefined) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const makerUserId = getMakerUserId(req);

    if (!makerUserId) {
      res.status(StatusCodes.BAD_REQUEST).json(
        errorResponse({
          message: "Maker user id was not provided",
          code: "MAKER_ID_MISSING",
          correlationId: req.context?.correlationId
        })
      );
      return;
    }

    try {
      assertMakerCheckerSeparation(req.user?.id ?? "", makerUserId);
      next();
    } catch (error) {
      if (error instanceof Error && "statusCode" in error && "code" in error) {
        const appError = error as {
          message: string;
          statusCode: number;
          code: string;
          details?: unknown;
        };

        res.status(appError.statusCode).json(
          errorResponse({
            message: appError.message,
            code: appError.code,
            details: appError.details,
            correlationId: req.context?.correlationId
          })
        );
        return;
      }

      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(
        errorResponse({
          message: "Maker-checker guard failed",
          code: "MAKER_CHECKER_GUARD_ERROR",
          correlationId: req.context?.correlationId
        })
      );
    }
  };
}
