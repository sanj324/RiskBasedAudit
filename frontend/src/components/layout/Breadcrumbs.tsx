import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export function Breadcrumbs() {
  const location = useLocation();
  const pathSegments = location.pathname.split("/").filter(Boolean);

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <li>
          <Link className="font-medium text-slate-700 transition hover:text-slate-950" to="/dashboard">
            Home
          </Link>
        </li>
        {pathSegments.map((segment, index) => {
          const href = `/${pathSegments.slice(0, index + 1).join("/")}`;
          const label = segment.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

          return (
            <li key={href} className="flex items-center gap-2">
              <ChevronRight className="h-4 w-4" />
              <Link className="transition hover:text-slate-950" to={href}>
                {label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
