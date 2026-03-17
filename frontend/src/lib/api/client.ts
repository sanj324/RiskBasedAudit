import type { AxiosRequestConfig } from "axios";

import { api, type ApiSuccessEnvelope } from "@/lib/axios";

import { buildQueryParams, type QueryParamValue } from "./params";

export async function getRequest<TResponse>(
  url: string,
  params?: Record<string, QueryParamValue>,
  config?: AxiosRequestConfig
) {
  const response = await api.get<ApiSuccessEnvelope<TResponse>>(url, {
    ...config,
    params: buildQueryParams(params)
  });

  return response.data;
}

export async function postRequest<TResponse, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig
) {
  const response = await api.post<ApiSuccessEnvelope<TResponse>>(url, payload, config);
  return response.data;
}

export async function patchRequest<TResponse, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig
) {
  const response = await api.patch<ApiSuccessEnvelope<TResponse>>(url, payload, config);
  return response.data;
}

export async function putRequest<TResponse, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig
) {
  const response = await api.put<ApiSuccessEnvelope<TResponse>>(url, payload, config);
  return response.data;
}

export async function deleteRequest<TResponse>(
  url: string,
  config?: AxiosRequestConfig
) {
  const response = await api.delete<ApiSuccessEnvelope<TResponse>>(url, config);
  return response.data;
}
