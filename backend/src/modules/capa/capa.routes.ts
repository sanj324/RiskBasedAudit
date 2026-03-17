import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { capaController } from "./capa.controller";

const capaRouter = Router();

capaRouter.use(authMiddleware);

capaRouter.get("/", requirePermissions("capa.view"), capaController.list);
capaRouter.get("/dashboard", requirePermissions("mis.view"), capaController.dashboard);
capaRouter.get("/:capaId", requirePermissions("capa.view"), capaController.detail);
capaRouter.post("/", requirePermissions("capa.create"), capaController.create);
capaRouter.patch("/:capaId", requirePermissions("capa.edit"), capaController.update);
capaRouter.post("/:capaId/progress", requirePermissions("capa.submit"), capaController.progress);
capaRouter.post("/:capaId/extensions", requirePermissions("capa.submit"), capaController.requestExtension);
capaRouter.post(
  "/:capaId/extensions/:requestId/review",
  requirePermissions(["capa.review", "approval.approve"]),
  capaController.approveExtension
);
capaRouter.post("/:capaId/submit-closure", requirePermissions("capa.submit"), capaController.submitClosure);
capaRouter.post("/:capaId/validate", requirePermissions(["capa.review", "approval.approve"]), capaController.validateClosure);
capaRouter.post("/:capaId/close", requirePermissions("capa.close"), capaController.close);
capaRouter.post("/:capaId/reopen", requirePermissions("capa.close"), capaController.reopen);

export default capaRouter;
