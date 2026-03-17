import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { permissionMiddleware } from "../../middleware/permissionMiddleware";
import { approvalController } from "./approval.controller";

const approvalRouter = Router();

approvalRouter.use(authMiddleware);

approvalRouter.get("/", permissionMiddleware(["approval.view", "approval.approve"], { match: "any" }), approvalController.list);
approvalRouter.get("/:requestId", permissionMiddleware(["approval.view", "approval.approve"], { match: "any" }), approvalController.detail);
approvalRouter.post("/", permissionMiddleware(["approval.view", "approval.approve"], { match: "any" }), approvalController.create);
approvalRouter.post("/:requestId/approve", permissionMiddleware("approval.approve"), approvalController.approve);
approvalRouter.post("/:requestId/reject", permissionMiddleware("approval.approve"), approvalController.reject);
approvalRouter.post("/:requestId/escalate", permissionMiddleware("approval.approve"), approvalController.escalate);

export default approvalRouter;
