import { permissionMiddleware } from "../../middleware/permissionMiddleware";
import { createMockNext, createMockRequest, createMockResponse } from "../helpers/http";

describe("permissionMiddleware", () => {
  it("allows access when all required permissions are present", () => {
    const req = createMockRequest({
      user: {
        id: "user-1",
        email: "manager@bank.local",
        roles: ["AUDIT_MANAGER"],
        permissions: ["audit.plan.view", "audit.plan.approve"],
        branchIds: ["BR001"]
      }
    });
    const res = createMockResponse();
    const next = createMockNext();

    permissionMiddleware(["audit.plan.view", "audit.plan.approve"])(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it("returns 403 when required permissions are missing", () => {
    const req = createMockRequest({
      user: {
        id: "user-2",
        email: "auditor@bank.local",
        roles: ["AUDITOR"],
        permissions: ["audit.plan.view"],
        branchIds: ["BR001"]
      }
    });
    const res = createMockResponse();
    const next = createMockNext();

    permissionMiddleware(["audit.plan.view", "audit.plan.approve"])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: "FORBIDDEN"
        })
      })
    );
    expect(next).not.toHaveBeenCalled();
  });
});
