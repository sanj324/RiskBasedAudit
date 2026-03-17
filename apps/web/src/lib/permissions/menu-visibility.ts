import type { AuthenticatedUser } from "./access-control";
import { canAccessRoute } from "./access-control";

export type MenuItem = {
  label: string;
  href: string;
  permissions?: string[];
  match?: "all" | "any";
  branchScoped?: boolean;
};

export function getVisibleMenuItems(
  user: AuthenticatedUser | null,
  menuItems: MenuItem[],
  branchId?: string | null
): MenuItem[] {
  return menuItems.filter((item) =>
    canAccessRoute(
      user,
      {
        isAuthenticated: true,
        permissions: item.permissions,
        match: item.match,
        branchScoped: item.branchScoped
      },
      branchId
    )
  );
}
