import { StatusCodes } from "http-status-codes";

import { AppError } from "../../../utils/appError";

type AuthorizationContext = {
  permissions: string[];
  branchIds: string[];
  userId: string;
};

type BranchFilterInput = {
  branchIds: string[];
  requestedBranchId?: string | null;
  hasAllBranchAccess?: boolean;
};

export function hasAllPermissions(grantedPermissions: string[], requiredPermissions: string[]): boolean {
  return requiredPermissions.every((permission) => grantedPermissions.includes(permission));
}

export function hasAnyPermission(grantedPermissions: string[], requiredPermissions: string[]): boolean {
  return requiredPermissions.some((permission) => grantedPermissions.includes(permission));
}

export function assertPermissions(
  context: AuthorizationContext,
  requiredPermissions: string[],
  message = "Insufficient permissions"
): void {
  if (!hasAllPermissions(context.permissions, requiredPermissions)) {
    throw new AppError(message, StatusCodes.FORBIDDEN, "FORBIDDEN", {
      requiredPermissions
    });
  }
}

export function assertBranchAccess(
  context: AuthorizationContext,
  requestedBranchId: string,
  hasAllBranchAccess = false
): void {
  if (hasAllBranchAccess) {
    return;
  }

  if (!context.branchIds.includes(requestedBranchId)) {
    throw new AppError(
      "Branch access denied",
      StatusCodes.FORBIDDEN,
      "BRANCH_SCOPE_FORBIDDEN",
      { requestedBranchId }
    );
  }
}

export function assertMakerCheckerSeparation(currentUserId: string, makerUserId: string): void {
  if (currentUserId === makerUserId) {
    throw new AppError(
      "Maker cannot approve or authorize their own request",
      StatusCodes.FORBIDDEN,
      "MAKER_CHECKER_VIOLATION"
    );
  }
}

export function buildBranchAwareFilter(input: BranchFilterInput) {
  if (input.requestedBranchId) {
    return {
      branchId: input.requestedBranchId
    };
  }

  if (input.hasAllBranchAccess) {
    return {};
  }

  return {
    branchId: {
      in: input.branchIds
    }
  };
}
