import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig } from "axios";

import { useAuthStore } from "@/store/authStore";

export type ApiSuccessEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown> | null;
};

export type ApiErrorEnvelope = {
  success: false;
  message: string;
  error?: {
    code?: string;
    correlationId?: string | null;
    details?: unknown;
  };
};

export type NormalizedApiError = {
  message: string;
  code: string;
  status: number;
  correlationId?: string | null;
  details?: unknown;
};

const baseURL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api/v1";

const refreshClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json"
  }
});

export const api: AxiosInstance = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json"
  }
});

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

function normalizeApiError(error: unknown): NormalizedApiError {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    return {
      message: error.response?.data?.message ?? error.message ?? "Request failed",
      code: error.response?.data?.error?.code ?? "API_ERROR",
      status: error.response?.status ?? 500,
      correlationId: error.response?.data?.error?.correlationId ?? null,
      details: error.response?.data?.error?.details
    };
  }

  return {
    message: error instanceof Error ? error.message : "Unexpected error",
    code: "UNKNOWN_ERROR",
    status: 500
  };
}

async function refreshAccessToken(): Promise<string | null> {
  const store = useAuthStore.getState();
  const refreshToken = store.refreshToken;

  if (!refreshToken) {
    store.clearAuth();
    return null;
  }

  try {
    const response = await refreshClient.post<
      ApiSuccessEnvelope<{
        accessToken: string;
        refreshToken?: string;
        user?: unknown;
      }>
    >("/auth/refresh", {
      refreshToken
    });

    const nextAccessToken = response.data.data.accessToken;
    const nextRefreshToken = response.data.data.refreshToken ?? refreshToken;

    store.setTokens({
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken
    });

    return nextAccessToken;
  } catch {
    store.clearAuth();
    return null;
  }
}

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorEnvelope>) => {
    const originalRequest = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      if (!isRefreshing) {
        isRefreshing = true;
        refreshPromise = refreshAccessToken().finally(() => {
          isRefreshing = false;
          refreshPromise = null;
        });
      }

      const newAccessToken = await refreshPromise;

      if (newAccessToken) {
        originalRequest.headers = {
          ...(originalRequest.headers ?? {}),
          Authorization: `Bearer ${newAccessToken}`
        };

        return api(originalRequest);
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export { normalizeApiError };
