import { Bell, Search } from "lucide-react";

import { useAuthStore } from "@/store/authStore";

export function Header() {
  const user = useAuthStore((state) => state.user);

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-white px-4 py-2 shadow-soft">
          <Search className="h-4 w-4 text-slate-400" />
          <span className="text-sm text-slate-500">Search audits, branches, observations</span>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            className="rounded-full border border-border bg-white p-2 text-slate-500 transition hover:text-slate-700"
          >
            <Bell className="h-5 w-5" />
          </button>
          <div className="rounded-2xl border border-border bg-white px-4 py-2 shadow-soft">
            <p className="text-sm font-semibold text-slate-900">{user?.fullName ?? "Guest User"}</p>
            <p className="text-xs text-slate-500">{user?.roles?.join(", ") ?? "No active role"}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
