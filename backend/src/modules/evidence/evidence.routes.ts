import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { permissionMiddleware } from "../../middleware/permissionMiddleware";
import { evidenceController } from "./evidence.controller";
import { uploadMiddleware } from "./evidence.validation";

const evidenceRouter = Router();

evidenceRouter.use(authMiddleware);

evidenceRouter.get("/", permissionMiddleware(["audit.engagement.view", "observation.view"], { match: "any" }), evidenceController.list);
evidenceRouter.post(
  "/upload",
  permissionMiddleware(["audit.engagement.create", "observation.create", "capa.submit"], { match: "any" }),
  uploadMiddleware.single("file"),
  evidenceController.upload
);
evidenceRouter.get(
  "/:documentId/download",
  permissionMiddleware(["audit.engagement.view", "observation.view", "capa.view"], { match: "any" }),
  evidenceController.download
);
evidenceRouter.get(
  "/:documentId/preview",
  permissionMiddleware(["audit.engagement.view", "observation.view", "capa.view"], { match: "any" }),
  evidenceController.preview
);
evidenceRouter.delete(
  "/:documentId",
  permissionMiddleware(["audit.engagement.create", "observation.edit", "capa.edit"], { match: "any" }),
  evidenceController.delete
);

export default evidenceRouter;
