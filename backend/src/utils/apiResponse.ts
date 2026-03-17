type SuccessResponseOptions<T> = {
  message: string;
  data: T;
  meta?: Record<string, unknown>;
};

type ErrorResponseOptions = {
  message: string;
  code: string;
  correlationId?: string;
  details?: unknown;
};

export function successResponse<T>({ message, data, meta }: SuccessResponseOptions<T>) {
  return {
    success: true,
    message,
    data,
    meta: meta ?? null
  };
}

export function errorResponse({ message, code, correlationId, details }: ErrorResponseOptions) {
  return {
    success: false,
    message,
    error: {
      code,
      correlationId: correlationId ?? null,
      details: details ?? null
    }
  };
}

