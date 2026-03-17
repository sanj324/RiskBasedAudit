import type { NextFunction, Request, Response } from "express";

export function createMockRequest(overrides: Partial<Request> = {}): Request {
  const req = {
    headers: {},
    params: {},
    query: {},
    body: {},
    ip: "::1",
    method: "GET",
    originalUrl: "/test",
    context: {
      correlationId: "test-correlation-id",
      requestStartedAt: new Date().toISOString()
    },
    addAuditEvent: vi.fn(),
    ...overrides
  } as unknown as Request;

  return req;
}

export function createMockResponse(): Response & {
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
} {
  const res = {} as Response & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };

  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);

  return res;
}

export function createMockNext(): NextFunction {
  return vi.fn() as unknown as NextFunction;
}
