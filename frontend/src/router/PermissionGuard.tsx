import type { PropsWithChildren } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuthStore } from "@/store/authStore";

type PermissionGuardProps = PropsWithChildren<{
  permissions: string[];
  match?: "all" | "any";
}>;

export function PermissionGuard({
  children,
  permissions,
  match = "all"
}: PermissionGuardProps) {
  const location = useLocation();
  const grantedPermissions = useAuthStore((state) => state.user?.permissions ?? []);

  const allowed =
    match === "all"
      ? permissions.every((permission) => grantedPermissions.includes(permission))
      : permissions.some((permission) => grantedPermissions.includes(permission));

  if (!allowed) {
    return <Navigate to="/unauthorized" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}
