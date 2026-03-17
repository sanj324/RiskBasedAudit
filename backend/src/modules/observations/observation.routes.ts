import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { observationController } from "./observation.controller";

const observationRouter = Router();

observationRouter.use(authMiddleware);

observationRouter.get("/", requirePermissions("observation.view"), observationController.list);
observationRouter.get("/:observationId", requirePermissions("observation.view"), observationController.detail);
observationRouter.post("/", requirePermissions("observation.create"), observationController.create);
observationRouter.patch("/:observationId", requirePermissions("observation.edit"), observationController.update);
observationRouter.post(
  "/:observationId/reviewer-remarks",
  requirePermissions(["observation.review", "observation.create"]),
  observationController.addReviewerRemarks
);
observationRouter.post(
  "/:observationId/review",
  requirePermissions(["observation.review", "observation.create"]),
  observationController.review
);
observationRouter.post(
  "/:observationId/approve",
  requirePermissions(["observation.review", "approval.approve"]),
  observationController.approve
);
observationRouter.post(
  "/:observationId/issue",
  requirePermissions(["observation.review", "approval.approve"]),
  observationController.issue
);
observationRouter.post(
  "/:observationId/respond",
  requirePermissions(["observation.create", "audit.engagement.create"]),
  observationController.respond
);
observationRouter.post(
  "/:observationId/accept",
  requirePermissions(["observation.review", "approval.approve"]),
  observationController.accept
);
observationRouter.post(
  "/:observationId/start-capa",
  requirePermissions(["observation.review", "approval.approve"]),
  observationController.startCapa
);
observationRouter.post(
  "/:observationId/submit-closure",
  requirePermissions(["observation.create", "audit.engagement.create"]),
  observationController.submitClosure
);
observationRouter.post(
  "/:observationId/verify",
  requirePermissions(["observation.review", "approval.approve"]),
  observationController.verify
);
observationRouter.post(
  "/:observationId/close",
  requirePermissions(["observation.close", "approval.approve"]),
  observationController.close
);
observationRouter.post(
  "/:observationId/reopen",
  requirePermissions(["observation.close", "approval.approve"]),
  observationController.reopen
);

export default observationRouter;
