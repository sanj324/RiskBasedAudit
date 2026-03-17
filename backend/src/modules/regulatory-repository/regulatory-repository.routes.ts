import { Router } from "express";

import { authMiddleware } from "../../middleware/authMiddleware";
import { requirePermissions } from "../access-control/guards/route-guards";
import { regulatoryRepositoryController } from "./regulatory-repository.controller";

const regulatoryRepositoryRouter = Router();

regulatoryRepositoryRouter.use(authMiddleware);

regulatoryRepositoryRouter.get("/", requirePermissions("compliance.map"), regulatoryRepositoryController.list);
regulatoryRepositoryRouter.get("/history/:documentCode", requirePermissions("compliance.map"), regulatoryRepositoryController.versionHistory);
regulatoryRepositoryRouter.get("/mappings/checklist/:checklistItemId", requirePermissions("compliance.map"), regulatoryRepositoryController.getChecklistMappings);
regulatoryRepositoryRouter.put("/mappings/checklist/:checklistItemId", requirePermissions("compliance.map"), regulatoryRepositoryController.mapChecklist);
regulatoryRepositoryRouter.get("/mappings/observation/:observationId", requirePermissions("compliance.map"), regulatoryRepositoryController.getObservationMappings);
regulatoryRepositoryRouter.put("/mappings/observation/:observationId", requirePermissions("compliance.map"), regulatoryRepositoryController.mapObservation);
regulatoryRepositoryRouter.get("/:documentId", requirePermissions("compliance.map"), regulatoryRepositoryController.detail);
regulatoryRepositoryRouter.post("/", requirePermissions("compliance.map"), regulatoryRepositoryController.create);
regulatoryRepositoryRouter.patch("/:documentId", requirePermissions("compliance.map"), regulatoryRepositoryController.update);
regulatoryRepositoryRouter.post("/:documentId/publish", requirePermissions("compliance.map"), regulatoryRepositoryController.requestPublish);
regulatoryRepositoryRouter.post(
  "/:documentId/approve",
  requirePermissions(["compliance.map", "approval.approve"]),
  regulatoryRepositoryController.approvePublish
);
regulatoryRepositoryRouter.post(
  "/:documentId/reject",
  requirePermissions(["compliance.map", "approval.approve"]),
  regulatoryRepositoryController.rejectPublish
);

export default regulatoryRepositoryRouter;
