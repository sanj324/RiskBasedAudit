import type { AuthenticatedUser } from "../../lib/permissions/access-control";
import { getVisibleMenuItems } from "../../lib/permissions/menu-visibility";
import { appNav } from "../../lib/constants/app-nav";

type AppSidebarProps = {
  user: AuthenticatedUser | null;
  branchId?: string | null;
};

export function AppSidebar({ user, branchId }: AppSidebarProps) {
  const visibleItems = getVisibleMenuItems(user, [...appNav], branchId);

  return (
    <aside>
      <nav>
        <ul>
          {visibleItems.map((item) => (
            <li key={item.href}>
              <a href={item.href}>{item.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
