export type AuthenticatedUser = {
  id: string;
  fullName?: string;
  roles: string[];
  permissions: string[];
  branchIds: string[];
};

export type AppRouteAccess = {
  isAuthenticated: boolean;
  permissions?: string[];
  match?: "all" | "any";
  branchScoped?: boolean;
};

export function hasAllPermissions(
  grantedPermissions: string[],
  requiredPermissions: string[]
): boolean {
  return requiredPermissions.every((permission) => grantedPermissions.includes(permission));
}

export function hasAnyPermission(
  grantedPermissions: string[],
  requiredPermissions: string[]
): boolean {
  return requiredPermissions.some((permission) => grantedPermissions.includes(permission));
}

export function canAccessBranch(user: AuthenticatedUser | null, branchId?: string | null): boolean {
  if (!user) {
    return false;
  }

  if (!branchId) {
    return true;
  }

  if (user.permissions.includes("branch.all")) {
    return true;
  }

  return user.branchIds.includes(branchId);
}

export function canAccessRoute(
  user: AuthenticatedUser | null,
  access: AppRouteAccess,
  branchId?: string | null
): boolean {
  if (!access.isAuthenticated) {
    return true;
  }

  if (!user) {
    return false;
  }

  if (access.permissions?.length) {
    const match = access.match ?? "all";
    const hasPermission =
      match === "all"
        ? hasAllPermissions(user.permissions, access.permissions)
        : hasAnyPermission(user.permissions, access.permissions);

    if (!hasPermission) {
      return false;
    }
  }

  if (access.branchScoped && branchId && !canAccessBranch(user, branchId)) {
    return false;
  }

  return true;
}
