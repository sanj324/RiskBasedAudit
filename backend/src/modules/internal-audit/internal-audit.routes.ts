import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { internalAuditController } from "./internal-audit.controller";

const internalAuditRouter = Router();

internalAuditRouter.use(authMiddleware);

internalAuditRouter.get("/", requirePermissions("audit.engagement.view"), internalAuditController.list);
internalAuditRouter.get("/:auditId", requirePermissions("audit.engagement.view"), internalAuditController.detail);
internalAuditRouter.post("/", requirePermissions("audit.engagement.create"), internalAuditController.create);
internalAuditRouter.patch("/:auditId/definition", requirePermissions("audit.engagement.create"), internalAuditController.updateDefinition);
internalAuditRouter.post(
  "/:auditId/assignments",
  requirePermissions(["audit.engagement.create", "audit.engagement.assign"]),
  internalAuditController.assign
);
internalAuditRouter.post("/:auditId/start", requirePermissions("audit.engagement.create"), internalAuditController.start);
internalAuditRouter.post(
  "/:auditId/checklist-responses",
  requirePermissions("audit.engagement.create"),
  internalAuditController.saveChecklistResponses
);
internalAuditRouter.post(
  "/:auditId/working-papers",
  requirePermissions("audit.engagement.create"),
  internalAuditController.addWorkingPaper
);
internalAuditRouter.post(
  "/:auditId/sample-tests",
  requirePermissions("audit.engagement.create"),
  internalAuditController.addSampleTest
);
internalAuditRouter.post("/:auditId/issues", requirePermissions("audit.engagement.create"), internalAuditController.createIssue);
internalAuditRouter.post(
  "/:auditId/reviewer-notes",
  requirePermissions(["audit.engagement.create", "audit.plan.approve"]),
  internalAuditController.addReviewerNote
);
internalAuditRouter.post(
  "/:auditId/submit-review",
  requirePermissions("audit.engagement.create"),
  internalAuditController.submitForReview
);
internalAuditRouter.post(
  "/:auditId/clarification",
  requirePermissions(["audit.engagement.create", "audit.plan.approve"]),
  internalAuditController.requestClarification
);
internalAuditRouter.post(
  "/:auditId/finalize",
  requirePermissions(["audit.engagement.create", "audit.plan.approve"]),
  internalAuditController.finalize
);
internalAuditRouter.post(
  "/:auditId/issue-report",
  requirePermissions(["audit.engagement.create", "audit.plan.approve"]),
  internalAuditController.issueReport
);
internalAuditRouter.post(
  "/:auditId/issues/:issueId/management-response",
  requirePermissions("audit.engagement.create"),
  internalAuditController.recordManagementResponse
);
internalAuditRouter.post(
  "/:auditId/issues/:issueId/open-capa",
  requirePermissions("audit.engagement.create"),
  internalAuditController.openCapa
);
internalAuditRouter.post(
  "/:auditId/issues/:issueId/close",
  requirePermissions("audit.engagement.close"),
  internalAuditController.closeIssue
);
internalAuditRouter.post("/:auditId/close", requirePermissions("audit.engagement.close"), internalAuditController.closeAudit);
internalAuditRouter.post("/:auditId/reopen", requirePermissions("audit.engagement.close"), internalAuditController.reopenAudit);

export default internalAuditRouter;
