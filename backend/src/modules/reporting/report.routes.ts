import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { reportController } from "./report.controller";

const reportRouter = Router();

reportRouter.use(authMiddleware);

reportRouter.get("/catalog", requirePermissions("reports.view"), reportController.catalog);
reportRouter.get("/history", requirePermissions("reports.view"), reportController.history);
reportRouter.post("/generate", requirePermissions("reports.export"), reportController.generate);

export default reportRouter;
