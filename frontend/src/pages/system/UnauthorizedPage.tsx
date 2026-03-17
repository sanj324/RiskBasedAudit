import { ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";

export function UnauthorizedPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <section className="max-w-xl rounded-3xl border border-border bg-white p-8 text-center shadow-soft">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 text-amber-700">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-600">Unauthorized</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-950">
          You do not have permission to access this area.
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Access in RBI Audit Nexus Pro is controlled through role-based permissions and branch-level scope.
          Contact your audit administrator if this restriction is unexpected.
        </p>
        <Link
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
          to="/dashboard"
        >
          Go to dashboard
        </Link>
      </section>
    </main>
  );
}
