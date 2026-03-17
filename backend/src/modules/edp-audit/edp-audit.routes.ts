import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { edpAuditController } from "./edp-audit.controller";

const edpAuditRouter = Router();

edpAuditRouter.use(authMiddleware);

edpAuditRouter.get("/", requirePermissions("audit.engagement.view"), edpAuditController.list);
edpAuditRouter.get("/:auditId", requirePermissions("audit.engagement.view"), edpAuditController.detail);
edpAuditRouter.post("/", requirePermissions("audit.engagement.create"), edpAuditController.create);
edpAuditRouter.patch("/:auditId/definition", requirePermissions("audit.engagement.create"), edpAuditController.updateDefinition);
edpAuditRouter.post("/:auditId/assignments", requirePermissions(["audit.engagement.create", "audit.engagement.assign"]), edpAuditController.assign);
edpAuditRouter.post("/:auditId/start", requirePermissions("audit.engagement.create"), edpAuditController.start);
edpAuditRouter.post("/:auditId/checklist-responses", requirePermissions("audit.engagement.create"), edpAuditController.saveResponses);
edpAuditRouter.post("/:auditId/evidence", requirePermissions("audit.engagement.create"), edpAuditController.addEvidence);
edpAuditRouter.post("/:auditId/findings", requirePermissions("audit.engagement.create"), edpAuditController.addFinding);
edpAuditRouter.patch("/:auditId/findings/:findingId/status", requirePermissions("audit.engagement.create"), edpAuditController.updateFindingStatus);
edpAuditRouter.post("/:auditId/submit-review", requirePermissions("audit.engagement.create"), edpAuditController.submitForReview);
edpAuditRouter.post("/:auditId/finalize", requirePermissions(["audit.engagement.create", "audit.plan.approve"]), edpAuditController.finalize);
edpAuditRouter.post("/:auditId/issue", requirePermissions(["audit.engagement.create", "audit.plan.approve"]), edpAuditController.issue);
edpAuditRouter.post("/:auditId/close", requirePermissions("audit.engagement.close"), edpAuditController.close);
edpAuditRouter.post("/:auditId/reopen", requirePermissions("audit.engagement.close"), edpAuditController.reopen);

export default edpAuditRouter;
