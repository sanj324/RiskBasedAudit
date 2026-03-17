import { useApiMutation, useApiQuery, postRequest, getRequest, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { useAuthStore, type AuthUser } from "@/store/authStore";

export type LoginRequest = {
  username: string;
  password: string;
};

export type ForgotPasswordRequest = {
  email: string;
};

export type ResetPasswordRequest = {
  token: string;
  password: string;
};

export type LoginResponse = {
  accessToken: string;
  refreshToken?: string;
  user: AuthUser;
};

export type SessionLog = {
  id: string;
  loginAt: string;
  logoutAt?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  authResult?: string | null;
};

export function login(payload: LoginRequest) {
  return postRequest<LoginResponse, LoginRequest>("/auth/login", payload);
}

export function logout() {
  return postRequest<{ success: boolean }, Record<string, never>>("/auth/logout", {});
}

export function refreshSession(refreshToken?: string | null) {
  return postRequest<LoginResponse, { refreshToken?: string | null }>("/auth/refresh", { refreshToken });
}

export function forgotPassword(payload: ForgotPasswordRequest) {
  return postRequest<{ accepted: boolean }, ForgotPasswordRequest>("/auth/forgot-password", payload);
}

export function resetPassword(payload: ResetPasswordRequest) {
  return postRequest<{ success: boolean }, ResetPasswordRequest>("/auth/reset-password", payload);
}

export function getCurrentUser() {
  return getRequest<AuthUser>("/auth/me");
}

export function getSessions() {
  return getRequest<SessionLog[]>("/auth/sessions");
}

export function useLoginMutation() {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useApiMutation({
    mutationFn: async (payload: LoginRequest) => {
      const response = await login(payload);
      return response.data;
    },
    onSuccess: (data) => {
      setAuth({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken ?? null
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser });
    }
  });
}

export function useLogoutMutation() {
  const clearAuth = useAuthStore((state) => state.clearAuth);

  return useApiMutation({
    mutationFn: async () => {
      const response = await logout();
      return response.data;
    },
    onSettled: () => {
      clearAuth();
      void queryClient.clear();
    }
  });
}

export function useCurrentUserQuery() {
  return useApiQuery({
    queryKey: queryKeys.auth.currentUser,
    queryFn: async () => {
      const response = await getCurrentUser();
      return response.data;
    }
  });
}

export function useSessionsQuery() {
  return useApiQuery({
    queryKey: queryKeys.auth.sessions,
    queryFn: async () => {
      const response = await getSessions();
      return response.data;
    }
  });
}

export function useForgotPasswordMutation() {
  return useApiMutation({
    mutationFn: async (payload: ForgotPasswordRequest) => {
      const response = await forgotPassword(payload);
      return response.data;
    }
  });
}

export function useResetPasswordMutation() {
  return useApiMutation({
    mutationFn: async (payload: ResetPasswordRequest) => {
      const response = await resetPassword(payload);
      return response.data;
    }
  });
}
