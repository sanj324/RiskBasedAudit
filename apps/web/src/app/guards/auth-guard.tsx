import type { ReactNode } from "react";

import type { AuthenticatedUser } from "../../lib/permissions/access-control";
import { UnauthorizedPage } from "../../features/unauthorized/pages/unauthorized-page";

type AuthGuardProps = {
  user: AuthenticatedUser | null;
  children: ReactNode;
};

export function AuthGuard({ user, children }: AuthGuardProps) {
  if (!user) {
    return <UnauthorizedPage />;
  }

  return <>{children}</>;
}
