import type { Prisma, PrismaClient } from "@prisma/client";
import {
  ApprovalStatus,
  ChecklistApprovalAction,
  ChecklistStatus
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  ChecklistQueryDto,
  CreateChecklistDto,
  PublishChecklistDto,
  ReviewChecklistPublishDto,
  UpdateChecklistDto
} from "./checklist.validation";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
};

export class ChecklistService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: ChecklistQueryDto) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });

    const where: Prisma.ChecklistMasterWhereInput = {
      ...(query.search
        ? {
            OR: [
              { checklistCode: { contains: query.search, mode: "insensitive" } },
              { title: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(query.checklistType ? { checklistType: query.checklistType } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.checklistCode ? { checklistCode: query.checklistCode } : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.checklistMaster.findMany({
        where,
        include: {
          preparedBy: { select: { id: true, fullName: true } },
          items: true,
          publicationRequests: {
            orderBy: { submittedAt: "desc" },
            take: 1,
            include: {
              maker: { select: { id: true, fullName: true } },
              checker: { select: { id: true, fullName: true } }
            }
          }
        },
        orderBy: [{ checklistCode: "asc" }, { version: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.checklistMaster.count({ where })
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

  async getDetail(checklistId: string) {
    const checklist = await this.prisma.checklistMaster.findUnique({
      where: { id: checklistId },
      include: {
        preparedBy: { select: { id: true, fullName: true } },
        supersededBy: { select: { id: true, checklistCode: true, version: true, status: true } },
        previousVersions: {
          select: { id: true, checklistCode: true, version: true, status: true, publishedAt: true },
          orderBy: { version: "desc" }
        },
        items: {
          orderBy: { displayOrder: "asc" }
        },
        publicationRequests: {
          orderBy: { submittedAt: "desc" },
          include: {
            maker: { select: { id: true, fullName: true } },
            checker: { select: { id: true, fullName: true } }
          }
        }
      }
    });

    if (!checklist) {
      throw new AppError("Checklist not found", StatusCodes.NOT_FOUND, "CHECKLIST_NOT_FOUND");
    }

    return checklist;
  }

  async create(payload: CreateChecklistDto, context: ServiceContext) {
    this.assertChecklistCreatePermission(context);

    const latestVersion = await this.prisma.checklistMaster.findFirst({
      where: { checklistCode: payload.checklistCode },
      orderBy: { version: "desc" }
    });

    const version = latestVersion ? latestVersion.version + 1 : 1;

    return this.prisma.checklistMaster.create({
      data: {
        checklistCode: payload.checklistCode,
        title: payload.title,
        checklistType: payload.checklistType,
        version,
        status: ChecklistStatus.DRAFT,
        effectiveFrom: payload.effectiveFrom ? new Date(payload.effectiveFrom) : null,
        preparedByUserId: context.actorUserId,
        description: payload.description ?? null,
        totalWeight: payload.items.reduce((sum, item) => sum + item.weight, 0),
        items: {
          create: payload.items.map((item) => ({
            itemCode: item.itemCode,
            sectionName: item.sectionName ?? null,
            itemText: item.itemText,
            guidanceText: item.guidanceText ?? null,
            mandatoryFlag: item.mandatoryFlag,
            responseType: item.responseType,
            weight: item.weight,
            evidenceRequired: item.evidenceRequired,
            regulatoryReference: item.regulatoryReference ?? null,
            policyReference: item.policyReference ?? null,
            displayOrder: item.displayOrder,
            activeFlag: item.activeFlag
          }))
        }
      },
      include: {
        items: { orderBy: { displayOrder: "asc" } }
      }
    });
  }

  async update(checklistId: string, payload: UpdateChecklistDto, context: ServiceContext) {
    this.assertChecklistCreatePermission(context);

    const checklist = await this.prisma.checklistMaster.findUnique({
      where: { id: checklistId },
      include: { items: true }
    });

    if (!checklist) {
      throw new AppError("Checklist not found", StatusCodes.NOT_FOUND, "CHECKLIST_NOT_FOUND");
    }

    if (checklist.status === ChecklistStatus.PUBLISHED || checklist.status === ChecklistStatus.SUPERSEDED) {
      throw new AppError(
        "Published or superseded checklist versions cannot be edited directly",
        StatusCodes.BAD_REQUEST,
        "CHECKLIST_VERSION_LOCKED"
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (payload.items) {
        await tx.checklistItem.deleteMany({
          where: { checklistMasterId: checklistId }
        });
      }

      const updatedChecklist = await tx.checklistMaster.update({
        where: { id: checklistId },
        data: {
          title: payload.title,
          description: payload.description ?? undefined,
          effectiveFrom: payload.effectiveFrom ? new Date(payload.effectiveFrom) : undefined,
          effectiveTo: payload.effectiveTo ? new Date(payload.effectiveTo) : undefined,
          totalWeight: payload.items
            ? payload.items.reduce((sum, item) => sum + item.weight, 0)
            : checklist.totalWeight,
          items: payload.items
            ? {
                create: payload.items.map((item) => ({
                  itemCode: item.itemCode,
                  sectionName: item.sectionName ?? null,
                  itemText: item.itemText,
                  guidanceText: item.guidanceText ?? null,
                  mandatoryFlag: item.mandatoryFlag,
                  responseType: item.responseType,
                  weight: item.weight,
                  evidenceRequired: item.evidenceRequired,
                  regulatoryReference: item.regulatoryReference ?? null,
                  policyReference: item.policyReference ?? null,
                  displayOrder: item.displayOrder,
                  activeFlag: item.activeFlag
                }))
              }
            : undefined
        },
        include: {
          items: { orderBy: { displayOrder: "asc" } }
        }
      });

      return updatedChecklist;
    });
  }

  async requestPublish(checklistId: string, payload: PublishChecklistDto, context: ServiceContext) {
    this.assertChecklistCreatePermission(context);

    const checklist = await this.prisma.checklistMaster.findUnique({
      where: { id: checklistId },
      include: { items: true }
    });

    if (!checklist) {
      throw new AppError("Checklist not found", StatusCodes.NOT_FOUND, "CHECKLIST_NOT_FOUND");
    }

    if (checklist.items.length === 0) {
      throw new AppError("Checklist must contain at least one item before publishing", StatusCodes.BAD_REQUEST, "CHECKLIST_EMPTY");
    }

    if (checklist.status === ChecklistStatus.PUBLISHED) {
      throw new AppError("Checklist is already published", StatusCodes.BAD_REQUEST, "CHECKLIST_ALREADY_PUBLISHED");
    }

    const existingPending = await this.prisma.checklistPublicationRequest.findFirst({
      where: {
        checklistMasterId: checklistId,
        status: ApprovalStatus.PENDING
      }
    });

    if (existingPending) {
      throw new AppError("A publish request is already pending for this checklist", StatusCodes.CONFLICT, "PUBLISH_REQUEST_EXISTS");
    }

    return this.prisma.$transaction(async (tx) => {
      const publishRequest = await tx.checklistPublicationRequest.create({
        data: {
          checklistMasterId: checklistId,
          action: ChecklistApprovalAction.PUBLISH,
          status: ApprovalStatus.PENDING,
          makerUserId: context.actorUserId,
          requestPayload: {
            effectiveFrom: payload.effectiveFrom,
            reviewRemarks: payload.reviewRemarks ?? null
          },
          reviewRemarks: payload.reviewRemarks ?? null
        }
      });

      await tx.checklistMaster.update({
        where: { id: checklistId },
        data: {
          status: ChecklistStatus.PENDING_PUBLISH,
          effectiveFrom: new Date(payload.effectiveFrom)
        }
      });

      return publishRequest;
    });
  }

  async approvePublish(checklistId: string, payload: ReviewChecklistPublishDto, context: ServiceContext) {
    this.assertChecklistApprovePermission(context);

    const checklist = await this.prisma.checklistMaster.findUnique({
      where: { id: checklistId }
    });

    if (!checklist) {
      throw new AppError("Checklist not found", StatusCodes.NOT_FOUND, "CHECKLIST_NOT_FOUND");
    }

    const request = await this.prisma.checklistPublicationRequest.findFirst({
      where: {
        checklistMasterId: checklistId,
        action: ChecklistApprovalAction.PUBLISH,
        status: ApprovalStatus.PENDING
      },
      orderBy: { submittedAt: "desc" }
    });

    if (!request) {
      throw new AppError("Pending publish request not found", StatusCodes.NOT_FOUND, "PUBLISH_REQUEST_NOT_FOUND");
    }

    if (request.makerUserId === context.actorUserId) {
      throw new AppError("Maker cannot approve own publish request", StatusCodes.FORBIDDEN, "MAKER_CHECKER_VIOLATION");
    }

    return this.prisma.$transaction(async (tx) => {
      const currentPublished = await tx.checklistMaster.findFirst({
        where: {
          checklistCode: checklist.checklistCode,
          status: ChecklistStatus.PUBLISHED
        },
        orderBy: { version: "desc" }
      });

      if (currentPublished) {
        await tx.checklistMaster.update({
          where: { id: currentPublished.id },
          data: {
            status: ChecklistStatus.SUPERSEDED,
            supersededById: checklistId,
            effectiveTo: new Date()
          }
        });
      }

      const updatedChecklist = await tx.checklistMaster.update({
        where: { id: checklistId },
        data: {
          status: ChecklistStatus.PUBLISHED,
          publishApprovedById: context.actorUserId,
          publishedAt: new Date(),
          effectiveFrom: checklist.effectiveFrom ?? new Date()
        },
        include: {
          items: { orderBy: { displayOrder: "asc" } },
          previousVersions: {
            select: { id: true, version: true, status: true, publishedAt: true },
            orderBy: { version: "desc" }
          }
        }
      });

      await tx.checklistPublicationRequest.update({
        where: { id: request.id },
        data: {
          checkerUserId: context.actorUserId,
          status: ApprovalStatus.APPROVED,
          reviewedAt: new Date(),
          reviewRemarks: payload.reviewRemarks
        }
      });

      return updatedChecklist;
    });
  }

  async rejectPublish(checklistId: string, payload: ReviewChecklistPublishDto, context: ServiceContext) {
    this.assertChecklistApprovePermission(context);

    const request = await this.prisma.checklistPublicationRequest.findFirst({
      where: {
        checklistMasterId: checklistId,
        action: ChecklistApprovalAction.PUBLISH,
        status: ApprovalStatus.PENDING
      },
      orderBy: { submittedAt: "desc" }
    });

    if (!request) {
      throw new AppError("Pending publish request not found", StatusCodes.NOT_FOUND, "PUBLISH_REQUEST_NOT_FOUND");
    }

    if (request.makerUserId === context.actorUserId) {
      throw new AppError("Maker cannot review own publish request", StatusCodes.FORBIDDEN, "MAKER_CHECKER_VIOLATION");
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.checklistPublicationRequest.update({
        where: { id: request.id },
        data: {
          checkerUserId: context.actorUserId,
          status: ApprovalStatus.REJECTED,
          reviewedAt: new Date(),
          reviewRemarks: payload.reviewRemarks
        }
      });

      return tx.checklistMaster.update({
        where: { id: checklistId },
        data: {
          status: ChecklistStatus.DRAFT
        },
        include: {
          items: { orderBy: { displayOrder: "asc" } }
        }
      });
    });
  }

  async getVersionHistory(checklistCode: string) {
    return this.prisma.checklistMaster.findMany({
      where: { checklistCode },
      include: {
        preparedBy: { select: { id: true, fullName: true } },
        publicationRequests: {
          orderBy: { submittedAt: "desc" },
          include: {
            maker: { select: { id: true, fullName: true } },
            checker: { select: { id: true, fullName: true } }
          }
        }
      },
      orderBy: { version: "desc" }
    });
  }

  private assertChecklistCreatePermission(context: ServiceContext) {
    if (!context.actorPermissionKeys.includes("audit.plan.create")) {
      throw new AppError("Checklist maintenance permission required", StatusCodes.FORBIDDEN, "FORBIDDEN");
    }
  }

  private assertChecklistApprovePermission(context: ServiceContext) {
    const permitted =
      context.actorPermissionKeys.includes("approval.approve") &&
      context.actorPermissionKeys.includes("audit.plan.approve");

    if (!permitted) {
      throw new AppError("Checklist publish approval permission required", StatusCodes.FORBIDDEN, "FORBIDDEN");
    }
  }
}
