import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { auditLogController } from "./audit-log.controller";

const auditLogRouter = Router();

auditLogRouter.use(authMiddleware);

auditLogRouter.get("/", requirePermissions("audittrail.view"), auditLogController.list);
auditLogRouter.get("/system", requirePermissions("audittrail.view"), auditLogController.systemLogs);
auditLogRouter.get("/:auditLogId", requirePermissions("audittrail.view"), auditLogController.detail);

export default auditLogRouter;
