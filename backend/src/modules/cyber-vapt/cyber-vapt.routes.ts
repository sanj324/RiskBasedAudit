import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { cyberVaptController } from "./cyber-vapt.controller";

const cyberVaptRouter = Router();

cyberVaptRouter.use(authMiddleware);

cyberVaptRouter.get("/dashboard", requirePermissions("audit.engagement.view"), cyberVaptController.dashboard);
cyberVaptRouter.get("/assets", requirePermissions("audit.engagement.view"), cyberVaptController.listAssets);
cyberVaptRouter.post("/assets", requirePermissions("audit.engagement.create"), cyberVaptController.createAsset);
cyberVaptRouter.get("/vulnerabilities", requirePermissions("audit.engagement.view"), cyberVaptController.listVulnerabilities);
cyberVaptRouter.get("/vulnerabilities/:vulnerabilityId", requirePermissions("audit.engagement.view"), cyberVaptController.detail);
cyberVaptRouter.post("/vulnerabilities", requirePermissions("audit.engagement.create"), cyberVaptController.createVulnerability);
cyberVaptRouter.patch("/vulnerabilities/:vulnerabilityId", requirePermissions("audit.engagement.create"), cyberVaptController.updateVulnerability);
cyberVaptRouter.post("/vulnerabilities/:vulnerabilityId/retest", requirePermissions("audit.engagement.create"), cyberVaptController.retest);
cyberVaptRouter.post("/vulnerabilities/:vulnerabilityId/close", requirePermissions("audit.engagement.close"), cyberVaptController.close);

export default cyberVaptRouter;
