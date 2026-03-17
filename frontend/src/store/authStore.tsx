import type { PropsWithChildren } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { create } from "zustand";

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  permissions: string[];
  branchIds: string[];
};

type AuthState = {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  setAuth: (payload: { user: AuthUser; accessToken: string; refreshToken?: string | null }) => void;
  setTokens: (payload: { accessToken: string; refreshToken?: string | null }) => void;
  clearAuth: () => void;
  hasPermission: (permission: string | string[]) => boolean;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  setAuth: ({ user, accessToken, refreshToken }) =>
    set({
      user,
      accessToken,
      refreshToken: refreshToken ?? null
    }),
  setTokens: ({ accessToken, refreshToken }) =>
    set((current) => ({
      ...current,
      accessToken,
      refreshToken: refreshToken ?? current.refreshToken
    })),
  clearAuth: () => set({ user: null, accessToken: null, refreshToken: null }),
  hasPermission: (permission) => {
    const permissions = get().user?.permissions ?? [];
    const required = Array.isArray(permission) ? permission : [permission];
    return required.every((item) => permissions.includes(item));
  }
}));

export function useMenuAccess(requiredPermissions?: string[], match: "all" | "any" = "all") {
  const user = useAuthStore((state) => state.user);

  if (!requiredPermissions?.length) {
    return Boolean(user);
  }

  return match === "all"
    ? requiredPermissions.every((permission) => user?.permissions.includes(permission))
    : requiredPermissions.some((permission) => user?.permissions.includes(permission));
}

export function AuthGuard({ children }: PropsWithChildren) {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}
