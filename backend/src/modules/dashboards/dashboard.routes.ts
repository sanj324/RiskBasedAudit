import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { dashboardController } from "./dashboard.controller";

const dashboardRouter = Router();

dashboardRouter.use(authMiddleware);

dashboardRouter.get("/executive", requirePermissions("mis.view"), dashboardController.executive);
dashboardRouter.get("/internal-audit", requirePermissions("mis.view"), dashboardController.internalAudit);
dashboardRouter.get("/concurrent-audit", requirePermissions("mis.view"), dashboardController.concurrentAudit);
dashboardRouter.get("/edp-is", requirePermissions("mis.view"), dashboardController.edpIs);
dashboardRouter.get("/cyber-vapt", requirePermissions("mis.view"), dashboardController.cyberVapt);
dashboardRouter.get("/capa", requirePermissions("mis.view"), dashboardController.capa);
dashboardRouter.get("/branch-risk", requirePermissions("mis.view"), dashboardController.branchRisk);
dashboardRouter.get("/compliance", requirePermissions("mis.view"), dashboardController.compliance);
dashboardRouter.get("/audit-committee", requirePermissions("mis.view"), dashboardController.auditCommittee);

export default dashboardRouter;
