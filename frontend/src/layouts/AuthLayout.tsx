import { Landmark, ShieldCheck } from "lucide-react";
import { Outlet } from "react-router-dom";

export function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(29,78,216,0.14),_transparent_35%),linear-gradient(180deg,_#f8fafc_0%,_#edf2f7_100%)] lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden flex-col justify-between bg-slate-950 px-12 py-14 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-amber-400/15 p-3 text-amber-300">
            <Landmark className="h-7 w-7" />
          </div>
          <div>
            <p className="text-lg font-semibold">RBI Audit Nexus Pro</p>
            <p className="text-sm text-slate-300">Enterprise Audit, Compliance and Assurance Platform</p>
          </div>
        </div>
        <div className="space-y-8">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.28em] text-amber-300">
              Secure Operations
            </p>
            <h1 className="max-w-xl text-4xl font-semibold leading-tight">
              A bank-grade control room for audit governance, branch oversight, and regulatory
              accountability.
            </h1>
          </div>
          <div className="grid gap-4">
            {[
              "Branch-level authorization with maker-checker enforcement",
              "Unified tracking for internal, concurrent, EDP and cyber audits",
              "Committee-ready MIS with traceable audit trail context"
            ].map((item) => (
              <div key={item} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 text-amber-300" />
                <p className="text-sm leading-6 text-slate-200">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
