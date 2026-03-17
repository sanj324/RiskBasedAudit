import jwt from "jsonwebtoken";

const systemLogCreate = vi.fn();

vi.mock("../../lib/prisma", () => ({
  prisma: {
    systemLogEntry: {
      create: systemLogCreate
    }
  }
}));

import { authMiddleware } from "../../middleware/authMiddleware";
import { createMockNext, createMockRequest, createMockResponse } from "../helpers/http";

describe("authMiddleware", () => {
  beforeEach(() => {
    systemLogCreate.mockResolvedValue(undefined);
  });

  it("returns 401 when bearer token is missing", () => {
    const req = createMockRequest();
    const res = createMockResponse();
    const next = createMockNext();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: "UNAUTHORIZED"
        })
      })
    );
    expect(req.addAuditEvent).toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when token is invalid", () => {
    const req = createMockRequest({
      headers: {
        authorization: "Bearer invalid-token"
      }
    });
    const res = createMockResponse();
    const next = createMockNext();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: "INVALID_TOKEN"
        })
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("hydrates req.user and calls next when token is valid", () => {
    const token = jwt.sign(
      {
        sub: "user-1",
        email: "auditor@bank.local",
        roles: ["AUDITOR"],
        permissions: ["audit.engagement.view"],
        branchIds: ["BR001"]
      },
      process.env.JWT_ACCESS_SECRET as string
    );

    const req = createMockRequest({
      headers: {
        authorization: `Bearer ${token}`
      }
    });
    const res = createMockResponse();
    const next = createMockNext();

    authMiddleware(req, res, next);

    expect(req.user).toEqual({
      id: "user-1",
      email: "auditor@bank.local",
      roles: ["AUDITOR"],
      permissions: ["audit.engagement.view"],
      branchIds: ["BR001"]
    });
    expect(next).toHaveBeenCalledOnce();
  });
});
