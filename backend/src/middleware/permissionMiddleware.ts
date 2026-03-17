import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { hasAllPermissions } from "../modules/access-control/utils/access-control";
import { errorResponse } from "../utils/apiResponse";

type PermissionMiddlewareOptions = {
  match?: "all" | "any";
};

export function permissionMiddleware(
  requiredPermissions: string | string[],
  options: PermissionMiddlewareOptions = {}
) {
  const required = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];
  const match = options.match ?? "all";

  return (req: Request, res: Response, next: NextFunction): void => {
    const grantedPermissions = req.user?.permissions ?? [];
    const isAuthorized =
      match === "all"
        ? hasAllPermissions(grantedPermissions, required)
        : required.some((permission) => grantedPermissions.includes(permission));

    if (!isAuthorized) {
      res.status(StatusCodes.FORBIDDEN).json(
        errorResponse({
          message: "Insufficient permissions",
          code: "FORBIDDEN",
          details: {
            requiredPermissions: required,
            match
          },
          correlationId: req.context?.correlationId
        })
      );
      return;
    }

    next();
  };
}
