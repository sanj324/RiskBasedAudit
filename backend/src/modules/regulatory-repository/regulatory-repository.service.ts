import type { Prisma, PrismaClient } from "@prisma/client";
import {
  ApprovalStatus,
  RepositoryApprovalAction,
  RepositoryDocumentStatus
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  CreateRepositoryDocumentDto,
  MappingDto,
  PublishRepositoryDto,
  RepositoryQueryDto,
  ReviewRepositoryDto,
  UpdateRepositoryDocumentDto
} from "./regulatory-repository.validation";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
};

export class RegulatoryRepositoryService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: RepositoryQueryDto) {
    const pagination = getPagination(query);
    const where: Prisma.RegulatoryDocumentWhereInput = {
      ...(query.search
        ? {
            OR: [
              { documentCode: { contains: query.search, mode: "insensitive" } },
              { title: { contains: query.search, mode: "insensitive" } },
              { applicability: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.documentCode ? { documentCode: query.documentCode } : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.regulatoryDocument.findMany({
        where,
        include: this.documentListInclude(),
        orderBy: [{ documentCode: "asc" }, { version: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.regulatoryDocument.count({ where })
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

  async getDetail(documentId: string) {
    const document = await this.prisma.regulatoryDocument.findUnique({
      where: { id: documentId },
      include: this.documentDetailInclude()
    });

    if (!document) {
      throw new AppError("Repository document not found", StatusCodes.NOT_FOUND, "REPOSITORY_DOCUMENT_NOT_FOUND");
    }

    return document;
  }

  async create(payload: CreateRepositoryDocumentDto, context: ServiceContext) {
    this.assertRepositoryCreatePermission(context);

    const latestVersion = await this.prisma.regulatoryDocument.findFirst({
      where: { documentCode: payload.documentCode },
      orderBy: { version: "desc" }
    });

    const version = latestVersion ? latestVersion.version + 1 : 1;

    return this.prisma.regulatoryDocument.create({
      data: {
        documentCode: payload.documentCode,
        title: payload.title,
        category: payload.category,
        version,
        status: RepositoryDocumentStatus.DRAFT,
        issuingAuthority: payload.issuingAuthority ?? null,
        applicability: payload.applicability,
        complianceLinkage: payload.complianceLinkage ?? null,
        description: payload.description ?? null,
        effectiveFrom: payload.effectiveFrom ? new Date(payload.effectiveFrom) : null,
        previousVersionId: latestVersion?.id ?? null,
        preparedByUserId: context.actorUserId,
        clauses: {
          create: payload.clauses.map((clause) => ({
            clauseNo: clause.clauseNo,
            clauseTitle: clause.clauseTitle ?? null,
            clauseText: clause.clauseText,
            applicability: clause.applicability ?? null,
            complianceLinkage: clause.complianceLinkage ?? null,
            displayOrder: clause.displayOrder,
            activeFlag: clause.activeFlag
          }))
        }
      },
      include: this.documentDetailInclude()
    });
  }

  async update(documentId: string, payload: UpdateRepositoryDocumentDto, context: ServiceContext) {
    this.assertRepositoryCreatePermission(context);

    const document = await this.prisma.regulatoryDocument.findUnique({
      where: { id: documentId },
      include: { clauses: true }
    });

    if (!document) {
      throw new AppError("Repository document not found", StatusCodes.NOT_FOUND, "REPOSITORY_DOCUMENT_NOT_FOUND");
    }

    if ([RepositoryDocumentStatus.PUBLISHED, RepositoryDocumentStatus.SUPERSEDED].includes(document.status)) {
      throw new AppError(
        "Published or superseded repository versions cannot be edited directly",
        StatusCodes.BAD_REQUEST,
        "REPOSITORY_DOCUMENT_LOCKED"
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (payload.clauses) {
        await tx.regulatoryClause.deleteMany({
          where: { regulatoryDocumentId: documentId }
        });
      }

      return tx.regulatoryDocument.update({
        where: { id: documentId },
        data: {
          title: payload.title,
          issuingAuthority: payload.issuingAuthority ?? undefined,
          applicability: payload.applicability,
          complianceLinkage: payload.complianceLinkage ?? undefined,
          description: payload.description ?? undefined,
          effectiveFrom: payload.effectiveFrom ? new Date(payload.effectiveFrom) : undefined,
          supersededAt: payload.supersededAt ? new Date(payload.supersededAt) : undefined,
          clauses: payload.clauses
            ? {
                create: payload.clauses.map((clause) => ({
                  clauseNo: clause.clauseNo,
                  clauseTitle: clause.clauseTitle ?? null,
                  clauseText: clause.clauseText,
                  applicability: clause.applicability ?? null,
                  complianceLinkage: clause.complianceLinkage ?? null,
                  displayOrder: clause.displayOrder,
                  activeFlag: clause.activeFlag
                }))
              }
            : undefined
        },
        include: this.documentDetailInclude()
      });
    });
  }

  async requestPublish(documentId: string, payload: PublishRepositoryDto, context: ServiceContext) {
    this.assertRepositoryCreatePermission(context);

    const document = await this.prisma.regulatoryDocument.findUnique({
      where: { id: documentId },
      include: { clauses: true }
    });

    if (!document) {
      throw new AppError("Repository document not found", StatusCodes.NOT_FOUND, "REPOSITORY_DOCUMENT_NOT_FOUND");
    }

    if (document.clauses.length === 0) {
      throw new AppError("Document must contain at least one clause before publishing", StatusCodes.BAD_REQUEST, "REPOSITORY_DOCUMENT_EMPTY");
    }

    const pendingRequest = await this.prisma.regulatoryDocumentPublicationRequest.findFirst({
      where: {
        regulatoryDocumentId: documentId,
        status: ApprovalStatus.PENDING
      }
    });

    if (pendingRequest) {
      throw new AppError("A publish request is already pending for this document", StatusCodes.CONFLICT, "REPOSITORY_PUBLISH_EXISTS");
    }

    return this.prisma.$transaction(async (tx) => {
      const request = await tx.regulatoryDocumentPublicationRequest.create({
        data: {
          regulatoryDocumentId: documentId,
          action: RepositoryApprovalAction.PUBLISH,
          status: ApprovalStatus.PENDING,
          makerUserId: context.actorUserId,
          requestPayload: {
            effectiveFrom: payload.effectiveFrom,
            reviewRemarks: payload.reviewRemarks ?? null
          },
          reviewRemarks: payload.reviewRemarks ?? null
        }
      });

      await tx.regulatoryDocument.update({
        where: { id: documentId },
        data: {
          status: RepositoryDocumentStatus.PENDING_PUBLISH,
          effectiveFrom: new Date(payload.effectiveFrom)
        }
      });

      return request;
    });
  }

  async approvePublish(documentId: string, payload: ReviewRepositoryDto, context: ServiceContext) {
    this.assertRepositoryApprovePermission(context);

    const document = await this.prisma.regulatoryDocument.findUnique({
      where: { id: documentId }
    });

    if (!document) {
      throw new AppError("Repository document not found", StatusCodes.NOT_FOUND, "REPOSITORY_DOCUMENT_NOT_FOUND");
    }

    const request = await this.prisma.regulatoryDocumentPublicationRequest.findFirst({
      where: {
        regulatoryDocumentId: documentId,
        action: RepositoryApprovalAction.PUBLISH,
        status: ApprovalStatus.PENDING
      },
      orderBy: { submittedAt: "desc" }
    });

    if (!request) {
      throw new AppError("Pending publish request not found", StatusCodes.NOT_FOUND, "REPOSITORY_PUBLISH_NOT_FOUND");
    }

    if (request.makerUserId === context.actorUserId) {
      throw new AppError("Maker cannot approve own publish request", StatusCodes.FORBIDDEN, "MAKER_CHECKER_VIOLATION");
    }

    return this.prisma.$transaction(async (tx) => {
      const currentPublished = await tx.regulatoryDocument.findFirst({
        where: {
          documentCode: document.documentCode,
          status: RepositoryDocumentStatus.PUBLISHED
        },
        orderBy: { version: "desc" }
      });

      if (currentPublished) {
        await tx.regulatoryDocument.update({
          where: { id: currentPublished.id },
          data: {
            status: RepositoryDocumentStatus.SUPERSEDED,
            supersededAt: new Date()
          }
        });
      }

      const updated = await tx.regulatoryDocument.update({
        where: { id: documentId },
        data: {
          status: RepositoryDocumentStatus.PUBLISHED,
          approvedByUserId: context.actorUserId,
          publishedAt: new Date(),
          effectiveFrom: document.effectiveFrom ?? new Date()
        },
        include: this.documentDetailInclude()
      });

      await tx.regulatoryDocumentPublicationRequest.update({
        where: { id: request.id },
        data: {
          checkerUserId: context.actorUserId,
          status: ApprovalStatus.APPROVED,
          reviewedAt: new Date(),
          reviewRemarks: payload.reviewRemarks
        }
      });

      return updated;
    });
  }

  async rejectPublish(documentId: string, payload: ReviewRepositoryDto, context: ServiceContext) {
    this.assertRepositoryApprovePermission(context);

    const request = await this.prisma.regulatoryDocumentPublicationRequest.findFirst({
      where: {
        regulatoryDocumentId: documentId,
        action: RepositoryApprovalAction.PUBLISH,
        status: ApprovalStatus.PENDING
      },
      orderBy: { submittedAt: "desc" }
    });

    if (!request) {
      throw new AppError("Pending publish request not found", StatusCodes.NOT_FOUND, "REPOSITORY_PUBLISH_NOT_FOUND");
    }

    if (request.makerUserId === context.actorUserId) {
      throw new AppError("Maker cannot review own publish request", StatusCodes.FORBIDDEN, "MAKER_CHECKER_VIOLATION");
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.regulatoryDocumentPublicationRequest.update({
        where: { id: request.id },
        data: {
          checkerUserId: context.actorUserId,
          status: ApprovalStatus.REJECTED,
          reviewedAt: new Date(),
          reviewRemarks: payload.reviewRemarks
        }
      });

      return tx.regulatoryDocument.update({
        where: { id: documentId },
        data: {
          status: RepositoryDocumentStatus.DRAFT
        },
        include: this.documentDetailInclude()
      });
    });
  }

  async getVersionHistory(documentCode: string) {
    return this.prisma.regulatoryDocument.findMany({
      where: { documentCode },
      include: {
        preparedBy: { select: { id: true, fullName: true } },
        approvedBy: { select: { id: true, fullName: true } },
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

  async mapChecklist(checklistItemId: string, payload: MappingDto, context: ServiceContext) {
    this.assertRepositoryCreatePermission(context);

    const checklistItem = await this.prisma.checklistItem.findUnique({
      where: { id: checklistItemId },
      select: { id: true }
    });

    if (!checklistItem) {
      throw new AppError("Checklist item not found", StatusCodes.NOT_FOUND, "CHECKLIST_ITEM_NOT_FOUND");
    }

    await this.assertPublishedClauses(payload.clauseIds);

    await this.prisma.$transaction([
      this.prisma.checklistClauseMapping.deleteMany({
        where: { checklistItemId }
      }),
      this.prisma.checklistClauseMapping.createMany({
        data: payload.clauseIds.map((clauseId) => ({
          checklistItemId,
          regulatoryClauseId: clauseId
        })),
        skipDuplicates: true
      })
    ]);

    return this.getChecklistMappings(checklistItemId);
  }

  async mapObservation(observationId: string, payload: MappingDto, context: ServiceContext) {
    this.assertRepositoryCreatePermission(context);

    const observation = await this.prisma.observation.findUnique({
      where: { id: observationId },
      select: { id: true }
    });

    if (!observation) {
      throw new AppError("Observation not found", StatusCodes.NOT_FOUND, "OBSERVATION_NOT_FOUND");
    }

    await this.assertPublishedClauses(payload.clauseIds);

    await this.prisma.$transaction([
      this.prisma.observationClauseMapping.deleteMany({
        where: { observationId }
      }),
      this.prisma.observationClauseMapping.createMany({
        data: payload.clauseIds.map((clauseId) => ({
          observationId,
          regulatoryClauseId: clauseId
        })),
        skipDuplicates: true
      })
    ]);

    return this.getObservationMappings(observationId);
  }

  async getChecklistMappings(checklistItemId: string) {
    return this.prisma.checklistClauseMapping.findMany({
      where: { checklistItemId },
      include: {
        regulatoryClause: {
          include: {
            regulatoryDocument: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  }

  async getObservationMappings(observationId: string) {
    return this.prisma.observationClauseMapping.findMany({
      where: { observationId },
      include: {
        regulatoryClause: {
          include: {
            regulatoryDocument: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  }

  private async assertPublishedClauses(clauseIds: string[]) {
    const clauses = await this.prisma.regulatoryClause.findMany({
      where: {
        id: { in: clauseIds }
      },
      include: {
        regulatoryDocument: true
      }
    });

    if (clauses.length !== clauseIds.length) {
      throw new AppError("One or more clauses were not found", StatusCodes.NOT_FOUND, "REPOSITORY_CLAUSE_NOT_FOUND");
    }

    const unpublished = clauses.find((item) => item.regulatoryDocument.status !== RepositoryDocumentStatus.PUBLISHED);
    if (unpublished) {
      throw new AppError("Only published document clauses can be mapped", StatusCodes.BAD_REQUEST, "REPOSITORY_CLAUSE_UNPUBLISHED");
    }
  }

  private assertRepositoryCreatePermission(context: ServiceContext) {
    if (!context.actorPermissionKeys.includes("compliance.map")) {
      throw new AppError("Repository maintenance permission required", StatusCodes.FORBIDDEN, "FORBIDDEN");
    }
  }

  private assertRepositoryApprovePermission(context: ServiceContext) {
    const permitted =
      context.actorPermissionKeys.includes("approval.approve") &&
      context.actorPermissionKeys.includes("compliance.map");

    if (!permitted) {
      throw new AppError("Repository publish approval permission required", StatusCodes.FORBIDDEN, "FORBIDDEN");
    }
  }

  private documentListInclude() {
    return {
      preparedBy: { select: { id: true, fullName: true } },
      clauses: true,
      publicationRequests: {
        orderBy: { submittedAt: "desc" },
        take: 1,
        include: {
          maker: { select: { id: true, fullName: true } },
          checker: { select: { id: true, fullName: true } }
        }
      }
    } satisfies Prisma.RegulatoryDocumentInclude;
  }

  private documentDetailInclude() {
    return {
      preparedBy: { select: { id: true, fullName: true } },
      approvedBy: { select: { id: true, fullName: true } },
      previousVersion: { select: { id: true, documentCode: true, version: true, status: true } },
      nextVersions: {
        select: { id: true, documentCode: true, version: true, status: true, publishedAt: true },
        orderBy: { version: "desc" }
      },
      clauses: { orderBy: { displayOrder: "asc" } },
      publicationRequests: {
        orderBy: { submittedAt: "desc" },
        include: {
          maker: { select: { id: true, fullName: true } },
          checker: { select: { id: true, fullName: true } }
        }
      }
    } satisfies Prisma.RegulatoryDocumentInclude;
  }
}
