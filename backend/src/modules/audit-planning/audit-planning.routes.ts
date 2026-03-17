import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { auditPlanningController } from "./audit-planning.controller";

const auditPlanningRouter = Router();

auditPlanningRouter.use(authMiddleware);

auditPlanningRouter.get("/audit-universe", requirePermissions("audit.plan.view"), auditPlanningController.listAuditUniverse);
auditPlanningRouter.post("/audit-universe", requirePermissions("audit.plan.create"), auditPlanningController.createAuditableUnit);
auditPlanningRouter.get("/risk-assessments", requirePermissions("audit.plan.view"), auditPlanningController.listRiskAssessments);
auditPlanningRouter.post("/risk-assessments", requirePermissions("audit.plan.create"), auditPlanningController.createRiskAssessment);
auditPlanningRouter.get("/annual-plans", requirePermissions("audit.plan.view"), auditPlanningController.listAnnualPlans);
auditPlanningRouter.get("/annual-plans/:planId", requirePermissions("audit.plan.view"), auditPlanningController.getAnnualPlan);
auditPlanningRouter.post("/annual-plans", requirePermissions("audit.plan.create"), auditPlanningController.createAnnualPlan);
auditPlanningRouter.post("/annual-plans/generate", requirePermissions("audit.plan.create"), auditPlanningController.generateAnnualPlan);
auditPlanningRouter.patch("/annual-plans/:planId", requirePermissions("audit.plan.create"), auditPlanningController.updateAnnualPlan);
auditPlanningRouter.post("/annual-plans/:planId/submit", requirePermissions("audit.plan.create"), auditPlanningController.submitAnnualPlan);
auditPlanningRouter.post("/annual-plans/:planId/approve", requirePermissions(["audit.plan.approve", "approval.approve"]), auditPlanningController.approveAnnualPlan);
auditPlanningRouter.post("/annual-plans/:planId/reject", requirePermissions(["audit.plan.approve", "approval.approve"]), auditPlanningController.rejectAnnualPlan);
auditPlanningRouter.get("/dashboard", requirePermissions("audit.plan.view"), auditPlanningController.dashboard);

export default auditPlanningRouter;
