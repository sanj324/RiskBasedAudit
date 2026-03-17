import { Router } from "express";
import { StatusCodes } from "http-status-codes";

import { prisma } from "../lib/prisma";
import { authMiddleware } from "../middleware/authMiddleware";
import { branchScopeMiddleware } from "../middleware/branchScopeMiddleware";
import { permissionMiddleware } from "../middleware/permissionMiddleware";
import {
  requireBranchAccess,
  requireMakerCheckerSeparation,
  requirePermissions
} from "../modules/access-control/guards/route-guards";
import { BranchScopeResolver } from "../modules/access-control/services/branch-scope.resolver";
import { PermissionService } from "../modules/access-control/services/permission.service";
import { RoleService } from "../modules/access-control/services/role.service";
import authRouter from "../modules/auth/auth.routes";
import auditPlanningRouter from "../modules/audit-planning/audit-planning.routes";
import approvalRouter from "../modules/approvals/approval.routes";
import auditLogRouter from "../modules/audit-logs/audit-log.routes";
import checklistRouter from "../modules/checklists/checklist.routes";
import capaRouter from "../modules/capa/capa.routes";
import cyberVaptRouter from "../modules/cyber-vapt/cyber-vapt.routes";
import dashboardRouter from "../modules/dashboards/dashboard.routes";
import edpAuditRouter from "../modules/edp-audit/edp-audit.routes";
import evidenceRouter from "../modules/evidence/evidence.routes";
import internalAuditRouter from "../modules/internal-audit/internal-audit.routes";
import observationRouter from "../modules/observations/observation.routes";
import reportRouter from "../modules/reporting/report.routes";
import regulatoryRepositoryRouter from "../modules/regulatory-repository/regulatory-repository.routes";
import branchRouter from "../modules/organization-branch/branch.routes";
import { successResponse } from "../utils/apiResponse";

const router = Router();
const permissionService = new PermissionService(prisma);
const roleService = new RoleService(prisma);
const branchScopeResolver = new BranchScopeResolver(prisma);

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check
 *     tags:
 *       - System
 *     responses:
 *       200:
 *         description: Service is healthy
 */
router.get("/health", async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(StatusCodes.OK).json(
      successResponse({
        message: "Service is healthy",
        data: {
          status: "ok",
          correlationId: req.context?.correlationId,
          timestamp: new Date().toISOString()
        }
      })
    );
  } catch (error) {
    next(error);
  }
});

router.get("/", (req, res) => {
  res.status(StatusCodes.OK).json(
    successResponse({
      message: "RBI Audit Nexus Pro backend is running",
      data: {
        docs: "/docs",
        correlationId: req.context?.correlationId
      }
    })
  );
});

router.use("/auth", authRouter);
router.use("/master/branches", branchRouter);
router.use("/master/checklists", checklistRouter);
router.use("/audit-logs", auditLogRouter);
router.use("/approvals", approvalRouter);
router.use("/capas", capaRouter);
router.use("/dashboards", dashboardRouter);
router.use("/planning", auditPlanningRouter);
router.use("/internal-audits", internalAuditRouter);
router.use("/edp-audits", edpAuditRouter);
router.use("/cyber-vapt", cyberVaptRouter);
router.use("/observations", observationRouter);
router.use("/documents", evidenceRouter);
router.use("/reports", reportRouter);
router.use("/repository", regulatoryRepositoryRouter);

/**
 * @openapi
 * /security/me/access-profile:
 *   get:
 *     summary: Get the current user's RBAC and branch scope profile
 *     tags:
 *       - Security
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Access profile retrieved
 */
router.get("/security/me/access-profile", authMiddleware, async (req, res, next) => {
  try {
    const profile = await permissionService.getUserAuthorizationProfile(req.user!.id);

    res.status(StatusCodes.OK).json(
      successResponse({
        message: "Access profile retrieved successfully",
        data: profile
      })
    );
  } catch (error) {
    next(error);
  }
});

/**
 * @openapi
 * /security/roles:
 *   get:
 *     summary: List roles with permission mappings
 *     tags:
 *       - Security
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Roles retrieved
 */
router.get(
  "/security/roles",
  authMiddleware,
  permissionMiddleware("roles.manage"),
  async (_req, res, next) => {
    try {
      const roles = await roleService.getRoles();

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Roles retrieved successfully",
          data: roles
        })
      );
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @openapi
 * /security/branches/{branchId}/audits:
 *   get:
 *     summary: Example of branch-aware protected route
 *     tags:
 *       - Security
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: branchId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Branch scoped audits retrieved
 */
router.get(
  "/security/branches/:branchId/audits",
  authMiddleware,
  requirePermissions("audit.engagement.view"),
  requireBranchAccess((req) => req.params.branchId),
  branchScopeMiddleware({ field: "branchId", source: "params", allowAllBranches: true }),
  async (req, res, next) => {
    try {
      const audits = await prisma.auditEngagement.findMany({
        where: req.accessControl?.branchFilter as Record<string, unknown>,
        orderBy: { startDate: "desc" },
        take: 20
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Branch scoped audits retrieved successfully",
          data: audits,
          meta: {
            requestedBranchId: req.accessControl?.requestedBranchId,
            hasAllBranchAccess: req.accessControl?.hasAllBranchAccess ?? false
          }
        })
      );
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @openapi
 * /security/approval-check:
 *   post:
 *     summary: Example of maker-checker protection
 *     tags:
 *       - Security
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Approval check passed
 */
router.post(
  "/security/approval-check",
  authMiddleware,
  requirePermissions(["approval.view", "approval.approve"]),
  requireMakerCheckerSeparation((req) => {
    const makerUserId = req.body?.makerUserId;
    return typeof makerUserId === "string" ? makerUserId : undefined;
  }),
  async (req, res) => {
    res.status(StatusCodes.OK).json(
      successResponse({
        message: "Maker-checker validation passed",
        data: {
          checkerUserId: req.user?.id ?? null,
          makerUserId: req.body?.makerUserId ?? null
        }
      })
    );
  }
);

/**
 * @openapi
 * /security/branches/filter:
 *   get:
 *     summary: Resolve branch-aware data filter for current user
 *     tags:
 *       - Security
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Branch filter resolved
 */
router.get(
  "/security/branches/filter",
  authMiddleware,
  async (req, res, next) => {
    try {
      const requestedBranchId =
        typeof req.query.branchId === "string" ? req.query.branchId : undefined;

      const branchScope = await branchScopeResolver.resolve({
        userId: req.user!.id,
        requestedBranchId,
        includeAllBranchesPermission: true
      });

      res.status(StatusCodes.OK).json(
        successResponse({
          message: "Branch scope resolved successfully",
          data: branchScope
        })
      );
    } catch (error) {
      next(error);
    }
  }
);

export default router;
