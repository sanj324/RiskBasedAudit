import type { ReactNode } from "react";

import type { AuthenticatedUser } from "../../lib/permissions/access-control";
import { canAccessRoute } from "../../lib/permissions/access-control";
import { UnauthorizedPage } from "../../features/unauthorized/pages/unauthorized-page";

type PermissionGuardProps = {
  user: AuthenticatedUser | null;
  permissions: string[];
  children: ReactNode;
  match?: "all" | "any";
};

export function PermissionGuard({
  user,
  permissions,
  children,
  match = "all"
}: PermissionGuardProps) {
  const allowed = canAccessRoute(user, {
    isAuthenticated: true,
    permissions,
    match
  });

  if (!allowed) {
    return <UnauthorizedPage />;
  }

  return <>{children}</>;
}
