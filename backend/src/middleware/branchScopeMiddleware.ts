import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import { buildBranchAwareFilter } from "../modules/access-control/utils/access-control";
import { errorResponse } from "../utils/apiResponse";

type BranchScopeSource = "params" | "query" | "body" | "headers";

type BranchScopeOptions = {
  field?: string;
  source?: BranchScopeSource;
  allowAllBranches?: boolean;
};

export function branchScopeMiddleware(options: BranchScopeOptions = {}) {
  const { field = "branchId", source = "params", allowAllBranches = false } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const scopedBranchIds = req.user?.branchIds ?? [];
    const branchId = extractBranchId(req, field, source);
    const hasAllBranchAccess = allowAllBranches && (req.user?.permissions.includes("branch.all") ?? false);

    if (!branchId && !hasAllBranchAccess) {
      res.status(StatusCodes.BAD_REQUEST).json(
        errorResponse({
          message: `Missing branch scope field: ${field}`,
          code: "BRANCH_SCOPE_MISSING",
          correlationId: req.context?.correlationId
        })
      );
      return;
    }

    if (branchId && !hasAllBranchAccess && !scopedBranchIds.includes(branchId)) {
      res.status(StatusCodes.FORBIDDEN).json(
        errorResponse({
          message: "Branch access denied",
          code: "BRANCH_SCOPE_FORBIDDEN",
          details: { branchId },
          correlationId: req.context?.correlationId
        })
      );
      return;
    }

    req.accessControl = {
      ...req.accessControl,
      branchFilter: buildBranchAwareFilter({
        branchIds: scopedBranchIds,
        requestedBranchId: branchId,
        hasAllBranchAccess
      }),
      requestedBranchId: branchId ?? null,
      hasAllBranchAccess
    };

    next();
  };
}

function extractBranchId(req: Request, field: string, source: BranchScopeSource): string | undefined {
  switch (source) {
    case "query": {
      const value = req.query[field];
      return typeof value === "string" ? value : undefined;
    }
    case "body": {
      const value = req.body?.[field];
      return typeof value === "string" ? value : undefined;
    }
    case "headers": {
      const value = req.headers[field.toLowerCase()];
      return typeof value === "string" ? value : undefined;
    }
    case "params":
    default: {
      return req.params[field];
    }
  }
}
