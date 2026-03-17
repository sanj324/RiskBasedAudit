import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";

const systemLogCreate = vi.fn();

vi.mock("../../lib/prisma", () => ({
  prisma: {
    systemLogEntry: {
      create: systemLogCreate
    }
  }
}));

import { authMiddleware } from "../../middleware/authMiddleware";
import { permissionMiddleware } from "../../middleware/permissionMiddleware";
import { branchScopeMiddleware } from "../../middleware/branchScopeMiddleware";
import { requireMakerCheckerSeparation } from "../../modules/access-control/guards/route-guards";

function buildToken(payload: Record<string, unknown>) {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET as string);
}

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.post(
    "/secure/:branchId/approvals/:makerUserId",
    authMiddleware,
    permissionMiddleware("approval.approve"),
    branchScopeMiddleware(),
    requireMakerCheckerSeparation((req) => req.params.makerUserId),
    (_req, res) => {
      res.json({ success: true });
    }
  );

  return app;
}

describe("security route integration", () => {
  it("returns 403 when branch scope is unauthorized", async () => {
    const app = createTestApp();
    const token = buildToken({
      sub: "checker-1",
      permissions: ["approval.approve"],
      branchIds: ["BR001"]
    });

    const response = await request(app)
      .post("/secure/BR999/approvals/maker-1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("BRANCH_SCOPE_FORBIDDEN");
  });

  it("returns 403 when maker tries to approve own request", async () => {
    const app = createTestApp();
    const token = buildToken({
      sub: "maker-1",
      permissions: ["approval.approve"],
      branchIds: ["BR001"]
    });

    const response = await request(app)
      .post("/secure/BR001/approvals/maker-1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("MAKER_CHECKER_VIOLATION");
  });

  it("returns 200 when auth, permission, branch scope, and maker-checker checks pass", async () => {
    const app = createTestApp();
    const token = buildToken({
      sub: "checker-1",
      permissions: ["approval.approve"],
      branchIds: ["BR001"]
    });

    const response = await request(app)
      .post("/secure/BR001/approvals/maker-1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true });
  });
});
