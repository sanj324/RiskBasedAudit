import { branchScopeMiddleware } from "../../middleware/branchScopeMiddleware";
import { createMockNext, createMockRequest, createMockResponse } from "../helpers/http";

describe("branchScopeMiddleware", () => {
  it("denies access when requested branch is outside user scope", () => {
    const req = createMockRequest({
      params: { branchId: "BR999" },
      user: {
        id: "user-1",
        email: "auditor@bank.local",
        roles: ["AUDITOR"],
        permissions: ["audit.engagement.view"],
        branchIds: ["BR001", "BR002"]
      }
    });
    const res = createMockResponse();
    const next = createMockNext();

    branchScopeMiddleware()(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("builds branch-aware filter when branch access is valid", () => {
    const req = createMockRequest({
      params: { branchId: "BR001" },
      user: {
        id: "user-1",
        email: "auditor@bank.local",
        roles: ["AUDITOR"],
        permissions: ["audit.engagement.view"],
        branchIds: ["BR001", "BR002"]
      }
    });
    const res = createMockResponse();
    const next = createMockNext();

    branchScopeMiddleware()(req, res, next);

    expect(req.accessControl).toEqual({
      branchFilter: { branchId: "BR001" },
      requestedBranchId: "BR001",
      hasAllBranchAccess: false
    });
    expect(next).toHaveBeenCalledOnce();
  });
});
