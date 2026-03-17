import type { Prisma, PrismaClient } from "@prisma/client";
import {
  ApprovalStatus,
  BranchApprovalAction,
  BranchRiskCategory,
  BranchType,
  RecordStatus
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import type { CreateBranchDto, UpdateBranchDto, BranchQueryDto } from "./branch.validation";
import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import { buildBranchAwareFilter } from "../access-control/utils/access-control";

type ServiceContext = {
  actorUserId: string;
  actorBranchIds: string[];
  actorPermissionKeys: string[];
};

const SENSITIVE_FIELDS: Array<keyof UpdateBranchDto> = [
  "branchCode",
  "branchName",
  "branchType",
  "branchStatus",
  "riskCategory",
  "regionId",
  "isActive"
];

export class BranchService {
  constructor(private readonly prisma: PrismaClient) {}

  async listBranches(query: BranchQueryDto, context: ServiceContext) {
    const pagination = getPagination({
      page: query.page,
      pageSize: query.pageSize
    });

    const branchFilter = buildBranchAwareFilter({
      branchIds: context.actorBranchIds,
      hasAllBranchAccess: context.actorPermissionKeys.includes("branch.all")
    }) as Prisma.BranchWhereInput;

    const where: Prisma.BranchWhereInput = {
      ...branchFilter,
      ...(query.search
        ? {
            OR: [
              { branchCode: { contains: query.search, mode: "insensitive" } },
              { branchName: { contains: query.search, mode: "insensitive" } },
              { city: { contains: query.search, mode: "insensitive" } },
              { state: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(query.branchType ? { branchType: query.branchType as never } : {}),
      ...(query.branchStatus ? { branchStatus: query.branchStatus as never } : {}),
      ...(query.riskCategory ? { riskCategory: query.riskCategory as never } : {}),
      ...(query.regionId ? { regionId: query.regionId } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.branch.findMany({
        where,
        include: {
          organization: true,
          region: true,
          changeRequests: {
            where: { status: ApprovalStatus.PENDING },
            select: { id: true, action: true, submittedAt: true }
          }
        },
        orderBy: [{ branchCode: "asc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.branch.count({ where })
    ]);

    return {
      items,
      pagination: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        total,
        totalPages: Math.ceil(total / pagination.pageSize)
      }
    };
  }

  async getBranchDetail(branchId: string, context: ServiceContext) {
    await this.assertBranchAccess(branchId, context);

    const branch = await this.prisma.branch.findUnique({
      where: { id: branchId },
      include: {
        organization: true,
        region: true,
        changeRequests: {
          orderBy: { submittedAt: "desc" },
          include: {
            maker: {
              select: { id: true, fullName: true, email: true }
            },
            checker: {
              select: { id: true, fullName: true, email: true }
            }
          }
        }
      }
    });

    if (!branch) {
      throw new AppError("Branch not found", StatusCodes.NOT_FOUND, "BRANCH_NOT_FOUND");
    }

    return branch;
  }

  async createBranch(payload: CreateBranchDto, context: ServiceContext) {
    await this.assertCanManageBranches(context);

    const existingBranch = await this.prisma.branch.findUnique({
      where: { branchCode: payload.branchCode }
    });

    if (existingBranch) {
      throw new AppError("Branch code already exists", StatusCodes.CONFLICT, "BRANCH_CODE_EXISTS");
    }

    const changeRequest = await this.prisma.branchChangeRequest.create({
      data: {
        action: BranchApprovalAction.CREATE,
        status: ApprovalStatus.PENDING,
        makerUserId: context.actorUserId,
        requestPayload: payload as Prisma.InputJsonValue,
        reason: payload.reason ?? "New branch creation request"
      }
    });

    return changeRequest;
  }

  async updateBranch(branchId: string, payload: UpdateBranchDto, context: ServiceContext) {
    await this.assertCanManageBranches(context);
    await this.assertBranchAccess(branchId, context);

    const branch = await this.prisma.branch.findUnique({
      where: { id: branchId }
    });

    if (!branch) {
      throw new AppError("Branch not found", StatusCodes.NOT_FOUND, "BRANCH_NOT_FOUND");
    }

    const isSensitiveChange = this.isSensitiveChange(branch, payload);

    if (isSensitiveChange) {
      const changeRequest = await this.prisma.branchChangeRequest.create({
        data: {
          branchId,
          action: payload.isActive === false ? BranchApprovalAction.DEACTIVATE : BranchApprovalAction.UPDATE,
          status: ApprovalStatus.PENDING,
          makerUserId: context.actorUserId,
          requestPayload: payload as Prisma.InputJsonValue,
          reason: payload.reason
        }
      });

      return {
        mode: "maker-checker",
        changeRequest
      };
    }

    const updatedBranch = await this.prisma.branch.update({
      where: { id: branchId },
      data: {
        regionId: payload.regionId ?? undefined,
        zoneName: payload.zoneName ?? undefined,
        branchCategory: payload.branchCategory ?? undefined,
        businessSegment: payload.businessSegment ?? undefined,
        networkType: payload.networkType ?? undefined,
        regionName: payload.regionName ?? undefined,
        state: payload.state ?? undefined,
        city: payload.city ?? undefined,
        address: payload.address ?? undefined,
        pinCode: payload.pinCode ?? undefined,
        contactEmail: payload.contactEmail ?? undefined,
        contactPhone: payload.contactPhone ?? undefined,
        openedOn: payload.openedOn ? new Date(payload.openedOn) : undefined,
        businessHours: payload.businessHours ?? undefined
      },
      include: {
        organization: true,
        region: true
      }
    });

    return {
      mode: "direct",
      branch: updatedBranch
    };
  }

  async getHierarchy(organizationId?: string) {
    const organizations = await this.prisma.organization.findMany({
      where: organizationId ? { id: organizationId } : undefined,
      include: {
        regions: {
          include: {
            branches: {
              orderBy: [{ branchType: "asc" }, { branchCode: "asc" }]
            }
          },
          orderBy: { regionName: "asc" }
        },
        branches: {
          where: {
            branchType: "HEAD_OFFICE"
          },
          orderBy: { branchCode: "asc" }
        }
      },
      orderBy: { name: "asc" }
    });

    return organizations;
  }

  async listPendingChangeRequests(context: ServiceContext) {
    await this.assertCanApproveBranches(context);

    return this.prisma.branchChangeRequest.findMany({
      where: {
        status: ApprovalStatus.PENDING
      },
      include: {
        branch: true,
        maker: {
          select: { id: true, fullName: true, email: true }
        }
      },
      orderBy: { submittedAt: "desc" }
    });
  }

  async approveChangeRequest(changeRequestId: string, reviewRemarks: string, context: ServiceContext) {
    await this.assertCanApproveBranches(context);

    const request = await this.prisma.branchChangeRequest.findUnique({
      where: { id: changeRequestId },
      include: {
        branch: true
      }
    });

    if (!request) {
      throw new AppError("Branch change request not found", StatusCodes.NOT_FOUND, "CHANGE_REQUEST_NOT_FOUND");
    }

    if (request.makerUserId === context.actorUserId) {
      throw new AppError(
        "Maker cannot approve their own request",
        StatusCodes.FORBIDDEN,
        "MAKER_CHECKER_VIOLATION"
      );
    }

    if (request.status !== ApprovalStatus.PENDING) {
      throw new AppError("Branch change request is not pending", StatusCodes.BAD_REQUEST, "INVALID_CHANGE_REQUEST_STATE");
    }

    const payload = request.requestPayload as Prisma.JsonObject;

    const result = await this.prisma.$transaction(async (tx) => {
      let branch = request.branch;

      if (request.action === BranchApprovalAction.CREATE) {
        branch = await tx.branch.create({
          data: this.mapBranchPayload(payload)
        });
      } else if (request.branchId) {
        branch = await tx.branch.update({
          where: { id: request.branchId },
          data: this.mapBranchPayload(payload)
        });
      }

      const updatedRequest = await tx.branchChangeRequest.update({
        where: { id: changeRequestId },
        data: {
          checkerUserId: context.actorUserId,
          reviewedAt: new Date(),
          reviewRemarks,
          status: ApprovalStatus.APPROVED
        }
      });

      return { branch, updatedRequest };
    });

    return result;
  }

  async rejectChangeRequest(changeRequestId: string, reviewRemarks: string, context: ServiceContext) {
    await this.assertCanApproveBranches(context);

    const request = await this.prisma.branchChangeRequest.findUnique({
      where: { id: changeRequestId }
    });

    if (!request) {
      throw new AppError("Branch change request not found", StatusCodes.NOT_FOUND, "CHANGE_REQUEST_NOT_FOUND");
    }

    if (request.makerUserId === context.actorUserId) {
      throw new AppError(
        "Maker cannot approve their own request",
        StatusCodes.FORBIDDEN,
        "MAKER_CHECKER_VIOLATION"
      );
    }

    return this.prisma.branchChangeRequest.update({
      where: { id: changeRequestId },
      data: {
        checkerUserId: context.actorUserId,
        reviewedAt: new Date(),
        reviewRemarks,
        status: ApprovalStatus.REJECTED
      }
    });
  }

  private async assertBranchAccess(branchId: string, context: ServiceContext) {
    if (context.actorPermissionKeys.includes("branch.all")) {
      return;
    }

    if (!context.actorBranchIds.includes(branchId)) {
      throw new AppError("Branch access denied", StatusCodes.FORBIDDEN, "BRANCH_SCOPE_FORBIDDEN", {
        branchId
      });
    }
  }

  private async assertCanManageBranches(context: ServiceContext) {
    if (!context.actorPermissionKeys.includes("branches.manage")) {
      throw new AppError("Branch management permission required", StatusCodes.FORBIDDEN, "FORBIDDEN");
    }
  }

  private async assertCanApproveBranches(context: ServiceContext) {
    const hasPermission =
      context.actorPermissionKeys.includes("approval.approve") &&
      context.actorPermissionKeys.includes("branches.manage");

    if (!hasPermission) {
      throw new AppError("Branch approval permission required", StatusCodes.FORBIDDEN, "FORBIDDEN");
    }
  }

  private isSensitiveChange(branch: Record<string, unknown>, payload: UpdateBranchDto) {
    return SENSITIVE_FIELDS.some((field) => payload[field] !== undefined && payload[field] !== branch[field]);
  }

  private mapBranchPayload(payload: Prisma.JsonObject) {
    return {
      organizationId: String(payload.organizationId),
      regionId: payload.regionId ? String(payload.regionId) : null,
      branchCode: String(payload.branchCode),
      branchName: String(payload.branchName),
      branchType: payload.branchType as BranchType,
      branchStatus: payload.branchStatus as RecordStatus,
      riskCategory: payload.riskCategory as BranchRiskCategory,
      zoneName: payload.zoneName ? String(payload.zoneName) : null,
      branchCategory: payload.branchCategory ? String(payload.branchCategory) : null,
      businessSegment: payload.businessSegment ? String(payload.businessSegment) : null,
      networkType: payload.networkType ? String(payload.networkType) : null,
      regionName: payload.regionName ? String(payload.regionName) : null,
      state: payload.state ? String(payload.state) : null,
      city: payload.city ? String(payload.city) : null,
      address: payload.address ? String(payload.address) : null,
      pinCode: payload.pinCode ? String(payload.pinCode) : null,
      contactEmail: payload.contactEmail ? String(payload.contactEmail) : null,
      contactPhone: payload.contactPhone ? String(payload.contactPhone) : null,
      openedOn: payload.openedOn ? new Date(String(payload.openedOn)) : null,
      businessHours: payload.businessHours ? String(payload.businessHours) : null,
      isActive: payload.isActive === undefined ? true : Boolean(payload.isActive)
    };
  }
}
