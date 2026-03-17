import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { branchController } from "./branch.controller";
import { requireBranchAccess, requirePermissions } from "../access-control/guards/route-guards";

const branchRouter = Router();

branchRouter.use(authMiddleware);

branchRouter.get("/", requirePermissions("branches.view"), branchController.list);
branchRouter.get("/hierarchy", requirePermissions("branches.view"), branchController.hierarchy);
branchRouter.get("/change-requests", requirePermissions(["branches.manage", "approval.approve"]), branchController.pendingRequests);
branchRouter.get(
  "/:branchId",
  requirePermissions("branches.view"),
  requireBranchAccess((req) => req.params.branchId),
  branchController.detail
);
branchRouter.post("/", requirePermissions("branches.manage"), branchController.create);
branchRouter.patch(
  "/:branchId",
  requirePermissions("branches.manage"),
  requireBranchAccess((req) => req.params.branchId),
  branchController.update
);
branchRouter.post(
  "/change-requests/:requestId/approve",
  requirePermissions(["branches.manage", "approval.approve"]),
  branchController.approveChange
);
branchRouter.post(
  "/change-requests/:requestId/reject",
  requirePermissions(["branches.manage", "approval.approve"]),
  branchController.rejectChange
);

export default branchRouter;
