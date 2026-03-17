import type { Prisma, PrismaClient } from "@prisma/client";
import { RetestResult, VulnerabilitySeverity, VulnerabilityStatus } from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  CloseVulnerabilityDto,
  CreateCyberAssetDto,
  CreateVulnerabilityDto,
  CyberAssetQueryDto,
  CyberDashboardQueryDto,
  RetestDto,
  UpdateVulnerabilityDto,
  VulnerabilityQueryDto
} from "./cyber-vapt.validation";

type ServiceContext = {
  actorUserId: string;
  actorBranchIds: string[];
  hasAllBranchAccess: boolean;
};

export class CyberVaptService {
  constructor(private readonly prisma: PrismaClient) {}

  async dashboard(query: CyberDashboardQueryDto, context: ServiceContext) {
    const branchWhere = this.buildBranchWhere(context, query.branchId);

    const [total, open, criticalOpen, overdue, pendingRetest, recentCritical] = await this.prisma.$transaction([
      this.prisma.cyberVulnerability.count({ where: branchWhere }),
      this.prisma.cyberVulnerability.count({ where: { ...branchWhere, status: { not: VulnerabilityStatus.CLOSED } } }),
      this.prisma.cyberVulnerability.count({
        where: { ...branchWhere, severity: VulnerabilitySeverity.CRITICAL, status: { not: VulnerabilityStatus.CLOSED } }
      }),
      this.prisma.cyberVulnerability.count({
        where: {
          ...branchWhere,
          status: { not: VulnerabilityStatus.CLOSED },
          targetClosureDate: { lt: new Date() }
        }
      }),
      this.prisma.cyberVulnerability.count({
        where: { ...branchWhere, status: VulnerabilityStatus.PENDING_RETEST }
      }),
      this.prisma.cyberVulnerability.findMany({
        where: {
          ...branchWhere,
          severity: VulnerabilitySeverity.CRITICAL,
          status: { not: VulnerabilityStatus.CLOSED }
        },
        include: {
          branch: true,
          cyberAsset: true,
          remediationOwner: { select: { id: true, fullName: true } }
        },
        orderBy: [{ targetClosureDate: "asc" }, { createdAt: "desc" }],
        take: 10
      })
    ]);

    return {
      metrics: {
        total,
        open,
        criticalOpen,
        overdue,
        pendingRetest
      },
      criticalAlerts: recentCritical
    };
  }

  async listAssets(query: CyberAssetQueryDto, context: ServiceContext) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });
    const where: Prisma.CyberAssetWhereInput = {
      ...(query.search
        ? {
            OR: [
              { assetCode: { contains: query.search, mode: "insensitive" } },
              { assetName: { contains: query.search, mode: "insensitive" } },
              { applicationName: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(query.criticality ? { criticality: query.criticality } : {}),
      ...this.buildBranchWhere(context, query.branchId)
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.cyberAsset.findMany({
        where,
        include: {
          branch: true,
          _count: { select: { vulnerabilities: true } }
        },
        orderBy: [{ criticality: "desc" }, { assetName: "asc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.cyberAsset.count({ where })
    ]);

    return {
      items,
      pagination: { page: pagination.page, pageSize: pagination.pageSize, total, totalPages: Math.ceil(total / pagination.pageSize) }
    };
  }

  async createAsset(payload: CreateCyberAssetDto, context: ServiceContext) {
    this.assertBranchAccess(context, payload.branchId);

    const existing = await this.prisma.cyberAsset.findUnique({ where: { assetCode: payload.assetCode } });
    if (existing) {
      throw new AppError("Asset code already exists", StatusCodes.CONFLICT, "ASSET_CODE_EXISTS");
    }

    return this.prisma.cyberAsset.create({
      data: {
        branchId: payload.branchId,
        assetCode: payload.assetCode,
        assetName: payload.assetName,
        assetType: payload.assetType,
        criticality: payload.criticality,
        environment: payload.environment,
        systemOwnerName: payload.systemOwnerName ?? null,
        applicationName: payload.applicationName ?? null,
        ipAddress: payload.ipAddress ?? null,
        hostname: payload.hostname ?? null,
        internetFacing: payload.internetFacing,
        activeFlag: payload.activeFlag
      },
      include: { branch: true }
    });
  }

  async listVulnerabilities(query: VulnerabilityQueryDto, context: ServiceContext) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });
    const where: Prisma.CyberVulnerabilityWhereInput = {
      ...(query.search
        ? {
            OR: [
              { vulnerabilityTitle: { contains: query.search, mode: "insensitive" } },
              { cveReference: { contains: query.search, mode: "insensitive" } },
              { impactedSystem: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(query.severity ? { severity: query.severity } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...this.buildBranchWhere(context, query.branchId)
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.cyberVulnerability.findMany({
        where,
        include: this.vulnerabilityInclude(),
        orderBy: [{ severity: "desc" }, { targetClosureDate: "asc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.cyberVulnerability.count({ where })
    ]);

    return {
      items,
      pagination: { page: pagination.page, pageSize: pagination.pageSize, total, totalPages: Math.ceil(total / pagination.pageSize) }
    };
  }

  async getVulnerability(vulnerabilityId: string, context: ServiceContext) {
    const vulnerability = await this.prisma.cyberVulnerability.findUnique({
      where: { id: vulnerabilityId },
      include: this.vulnerabilityInclude()
    });

    if (!vulnerability) {
      throw new AppError("Vulnerability not found", StatusCodes.NOT_FOUND, "VULNERABILITY_NOT_FOUND");
    }

    this.assertBranchAccess(context, vulnerability.branchId);
    return vulnerability;
  }

  async createVulnerability(payload: CreateVulnerabilityDto, context: ServiceContext) {
    this.assertBranchAccess(context, payload.branchId);

    const asset = await this.prisma.cyberAsset.findUnique({ where: { id: payload.cyberAssetId } });
    if (!asset || asset.branchId !== payload.branchId) {
      throw new AppError("Asset linkage is invalid for the selected branch", StatusCodes.BAD_REQUEST, "ASSET_LINK_INVALID");
    }

    return this.prisma.cyberVulnerability.create({
      data: {
        branchId: payload.branchId,
        cyberAssetId: payload.cyberAssetId,
        vulnerabilityTitle: payload.vulnerabilityTitle,
        cveReference: payload.cveReference ?? null,
        severity: payload.severity,
        exploitability: payload.exploitability,
        impactedSystem: payload.impactedSystem,
        remediationOwnerUserId: payload.remediationOwnerUserId,
        reportedByUserId: context.actorUserId,
        description: payload.description,
        recommendation: payload.recommendation,
        targetClosureDate: new Date(payload.targetClosureDate)
      },
      include: this.vulnerabilityInclude()
    });
  }

  async updateVulnerability(vulnerabilityId: string, payload: UpdateVulnerabilityDto, context: ServiceContext) {
    const vulnerability = await this.getVulnerability(vulnerabilityId, context);

    if (payload.status === VulnerabilityStatus.CLOSED) {
      throw new AppError("Use the closure workflow endpoint to close vulnerabilities", StatusCodes.BAD_REQUEST, "DIRECT_CLOSE_NOT_ALLOWED");
    }

    return this.prisma.cyberVulnerability.update({
      where: { id: vulnerabilityId },
      data: {
        vulnerabilityTitle: payload.vulnerabilityTitle,
        cveReference: payload.cveReference ?? undefined,
        severity: payload.severity ?? undefined,
        exploitability: payload.exploitability,
        impactedSystem: payload.impactedSystem,
        remediationOwnerUserId: payload.remediationOwnerUserId,
        description: payload.description,
        recommendation: payload.recommendation,
        targetClosureDate: payload.targetClosureDate ? new Date(payload.targetClosureDate) : undefined,
        status: payload.status ?? undefined
      },
      include: this.vulnerabilityInclude()
    });
  }

  async retest(vulnerabilityId: string, payload: RetestDto, context: ServiceContext) {
    const vulnerability = await this.getVulnerability(vulnerabilityId, context);

    return this.prisma.$transaction(async (tx) => {
      const retest = await tx.cyberVulnerabilityRetest.create({
        data: {
          cyberVulnerabilityId: vulnerabilityId,
          retestDate: new Date(payload.retestDate),
          result: payload.result as RetestResult,
          patchVerified: payload.patchVerified,
          verificationNotes: payload.verificationNotes ?? null,
          retestedByUserId: context.actorUserId
        }
      });

      const nextStatus =
        payload.result === RetestResult.PASS && payload.patchVerified
          ? VulnerabilityStatus.VERIFIED
          : VulnerabilityStatus.REOPENED;

      await tx.cyberVulnerability.update({
        where: { id: vulnerabilityId },
        data: {
          status: nextStatus,
          verifiedAt: nextStatus === VulnerabilityStatus.VERIFIED ? new Date() : null,
          verifiedByUserId: nextStatus === VulnerabilityStatus.VERIFIED ? context.actorUserId : null
        }
      });

      return retest;
    });
  }

  async close(vulnerabilityId: string, payload: CloseVulnerabilityDto, context: ServiceContext) {
    const vulnerability = await this.getVulnerability(vulnerabilityId, context);

    if (vulnerability.severity === VulnerabilitySeverity.CRITICAL && vulnerability.status !== VulnerabilityStatus.VERIFIED) {
      throw new AppError(
        "Critical vulnerabilities cannot be closed without verification",
        StatusCodes.BAD_REQUEST,
        "CRITICAL_VERIFICATION_REQUIRED"
      );
    }

    if (
      vulnerability.severity !== VulnerabilitySeverity.CRITICAL &&
      ![VulnerabilityStatus.VERIFIED, VulnerabilityStatus.REMEDIATION_IN_PROGRESS, VulnerabilityStatus.PENDING_RETEST].includes(vulnerability.status)
    ) {
      throw new AppError("Vulnerability is not in a closable state", StatusCodes.BAD_REQUEST, "VULNERABILITY_INVALID_CLOSE_STATE");
    }

    return this.prisma.cyberVulnerability.update({
      where: { id: vulnerabilityId },
      data: {
        status: VulnerabilityStatus.CLOSED,
        closedAt: new Date(),
        recommendation: `${vulnerability.recommendation}\nClosure Notes: ${payload.closureNotes}`
      },
      include: this.vulnerabilityInclude()
    });
  }

  private buildBranchWhere(context: ServiceContext, requestedBranchId?: string) {
    if (context.hasAllBranchAccess) {
      return requestedBranchId ? { branchId: requestedBranchId } : {};
    }

    return {
      branchId: requestedBranchId ? requestedBranchId : { in: context.actorBranchIds }
    };
  }

  private assertBranchAccess(context: ServiceContext, branchId: string) {
    if (!context.hasAllBranchAccess && !context.actorBranchIds.includes(branchId)) {
      throw new AppError("Branch access denied", StatusCodes.FORBIDDEN, "BRANCH_SCOPE_FORBIDDEN", { branchId });
    }
  }

  private vulnerabilityInclude() {
    return {
      branch: true,
      cyberAsset: true,
      remediationOwner: { select: { id: true, fullName: true, email: true } },
      reportedBy: { select: { id: true, fullName: true } },
      verifiedBy: { select: { id: true, fullName: true } },
      retests: {
        include: { retestedBy: { select: { id: true, fullName: true } } },
        orderBy: { retestDate: "desc" }
      }
    } satisfies Prisma.CyberVulnerabilityInclude;
  }
}
