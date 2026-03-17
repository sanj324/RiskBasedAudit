import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { checklistController } from "./checklist.controller";

const checklistRouter = Router();

checklistRouter.use(authMiddleware);

checklistRouter.get("/", requirePermissions("audit.plan.view"), checklistController.list);
checklistRouter.get("/versions/:checklistCode", requirePermissions("audit.plan.view"), checklistController.versionHistory);
checklistRouter.get("/:checklistId", requirePermissions("audit.plan.view"), checklistController.detail);
checklistRouter.post("/", requirePermissions("audit.plan.create"), checklistController.create);
checklistRouter.patch("/:checklistId", requirePermissions("audit.plan.create"), checklistController.update);
checklistRouter.post("/:checklistId/publish", requirePermissions("audit.plan.create"), checklistController.requestPublish);
checklistRouter.post(
  "/:checklistId/publish/approve",
  requirePermissions(["audit.plan.approve", "approval.approve"]),
  checklistController.approvePublish
);
checklistRouter.post(
  "/:checklistId/publish/reject",
  requirePermissions(["audit.plan.approve", "approval.approve"]),
  checklistController.rejectPublish
);

export default checklistRouter;
