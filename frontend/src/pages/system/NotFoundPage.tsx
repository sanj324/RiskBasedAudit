import { SearchX } from "lucide-react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <section className="max-w-xl rounded-3xl border border-border bg-white p-8 text-center shadow-soft">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-100 text-blue-700">
          <SearchX className="h-8 w-8" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-600">Not Found</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-950">The page you requested could not be found.</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          The route may have changed, or the resource may no longer be available in your current workspace.
        </p>
        <Link
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground"
          to="/dashboard"
        >
          Return to dashboard
        </Link>
      </section>
    </main>
  );
}
