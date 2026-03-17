import type { ReactNode } from "react";

import type { AuthenticatedUser } from "../../lib/permissions/access-control";
import { canAccessBranch } from "../../lib/permissions/access-control";
import { UnauthorizedPage } from "../../features/unauthorized/pages/unauthorized-page";

type BranchScopeGuardProps = {
  user: AuthenticatedUser | null;
  branchId?: string | null;
  children: ReactNode;
};

export function BranchScopeGuard({ user, branchId, children }: BranchScopeGuardProps) {
  if (!canAccessBranch(user, branchId)) {
    return <UnauthorizedPage />;
  }

  return <>{children}</>;
}
