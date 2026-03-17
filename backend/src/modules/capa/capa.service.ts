import type { CapaStatus, Prisma, PrismaClient } from "@prisma/client";
import { CapaExtensionStatus, CapaStatus as CapaStatusEnum, ObservationStatus } from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  CapaQueryDto,
  CloseCapaDto,
  ClosureSubmissionDto,
  CreateCapaDto,
  ExtensionApprovalDto,
  ExtensionRequestDto,
  ProgressUpdateDto,
  UpdateCapaDto,
  ValidationDto
} from "./capa.validation";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
  actorBranchIds: string[];
  hasAllBranchAccess: boolean;
};

export class CapaService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: CapaQueryDto, context: ServiceContext) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });
    const now = new Date();
    const where: Prisma.CapaWhereInput = {
      ...(query.search
        ? {
            OR: [
              { capaNo: { contains: query.search, mode: "insensitive" } },
              { actionPlan: { contains: query.search, mode: "insensitive" } },
              { observation: { title: { contains: query.search, mode: "insensitive" } } }
            ]
          }
        : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.ownerUserId ? { actionOwnerUserId: query.ownerUserId } : {}),
      ...(query.severity ? { observation: { severity: query.severity } } : {}),
      ...(query.overdueOnly
        ? {
            targetDate: { lt: now },
            status: { notIn: [CapaStatusEnum.CLOSED, CapaStatusEnum.VALIDATED] }
          }
        : {}),
      ...this.buildBranchWhere(context, query.branchId)
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.capa.findMany({
        where,
        include: this.listInclude(),
        orderBy: [{ updatedAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.capa.count({ where })
    ]);

    return {
      items: items.map((item) => this.withDerived(item)),
      pagination: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        total,
        totalPages: Math.ceil(total / pagination.pageSize)
      }
    };
  }

  async getDetail(capaId: string, context: ServiceContext) {
    const capa = await this.prisma.capa.findUnique({
      where: { id: capaId },
      include: this.detailInclude()
    });

    if (!capa) {
      throw new AppError("CAPA not found", StatusCodes.NOT_FOUND, "CAPA_NOT_FOUND");
    }

    this.assertBranchAccess(context, capa.linkedBranchId);
    return this.withDerived(capa);
  }

  async createFromObservation(payload: CreateCapaDto, context: ServiceContext) {
    const observation = await this.prisma.observation.findUnique({
      where: { id: payload.observationId },
      include: {
        owner: true
      }
    });

    if (!observation) {
      throw new AppError("Observation not found", StatusCodes.NOT_FOUND, "CAPA_OBSERVATION_NOT_FOUND");
    }

    this.assertBranchAccess(context, observation.linkedBranchId);

    if (![ObservationStatus.ISSUED, ObservationStatus.RESPONSE_RECEIVED, ObservationStatus.ACCEPTED, ObservationStatus.CAPA_IN_PROGRESS, ObservationStatus.REOPENED].includes(observation.status)) {
      throw new AppError(
        "CAPA can be created only for issued or response-stage observations",
        StatusCodes.BAD_REQUEST,
        "CAPA_OBSERVATION_INVALID_STATUS"
      );
    }

    const existing = await this.prisma.capa.findFirst({
      where: {
        observationId: payload.observationId,
        status: { not: CapaStatusEnum.CLOSED }
      },
      select: { id: true }
    });

    if (existing) {
      throw new AppError("An active CAPA already exists for this observation", StatusCodes.CONFLICT, "CAPA_ALREADY_EXISTS");
    }

    await this.assertOwner(payload.actionOwnerUserId);

    const capaNo = await this.generateCapaNo();

    return this.prisma.$transaction(async (tx) => {
      const capa = await tx.capa.create({
        data: {
          capaNo,
          observationId: payload.observationId,
          linkedBranchId: observation.linkedBranchId,
          actionPlan: payload.actionPlan,
          actionOwnerUserId: payload.actionOwnerUserId,
          targetDate: payload.targetDate,
          createdByUserId: context.actorUserId,
          lifecycleEvents: {
            create: {
              actorUserId: context.actorUserId,
              toStatus: CapaStatusEnum.OPEN,
              remarks: "CAPA created from observation"
            }
          }
        },
        include: this.detailInclude()
      });

      await tx.observation.update({
        where: { id: payload.observationId },
        data: { status: ObservationStatus.CAPA_IN_PROGRESS }
      });

      return capa;
    }).then((capa) => this.withDerived(capa));
  }

  async update(capaId: string, payload: UpdateCapaDto, context: ServiceContext) {
    const capa = await this.getDetail(capaId, context);

    if ([CapaStatusEnum.CLOSED, CapaStatusEnum.VALIDATED].includes(capa.status)) {
      throw new AppError("Closed or validated CAPA cannot be edited directly", StatusCodes.BAD_REQUEST, "CAPA_LOCKED");
    }

    if (payload.actionOwnerUserId) {
      await this.assertOwner(payload.actionOwnerUserId);
    }

    const updated = await this.prisma.capa.update({
      where: { id: capaId },
      data: {
        actionPlan: payload.actionPlan ?? undefined,
        actionOwnerUserId: payload.actionOwnerUserId ?? undefined,
        targetDate: payload.targetDate ?? undefined
      },
      include: this.detailInclude()
    });

    return this.withDerived(updated);
  }

  async addProgressUpdate(capaId: string, payload: ProgressUpdateDto, context: ServiceContext) {
    const capa = await this.getDetail(capaId, context);

    if ([CapaStatusEnum.CLOSED, CapaStatusEnum.VALIDATED].includes(capa.status)) {
      throw new AppError("Progress cannot be updated after validation or closure", StatusCodes.BAD_REQUEST, "CAPA_LOCKED");
    }

    const status = payload.completionPercent >= 100 ? CapaStatusEnum.IN_PROGRESS : (capa.status === CapaStatusEnum.OPEN ? CapaStatusEnum.IN_PROGRESS : capa.status);

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.capaProgressUpdate.create({
        data: {
          capaId,
          progressNote: payload.progressNote,
          completionPercent: payload.completionPercent,
          evidenceReferences: payload.evidenceReferences,
          createdByUserId: context.actorUserId
        }
      });

      return tx.capa.update({
        where: { id: capaId },
        data: {
          completionPercent: payload.completionPercent,
          currentProgressNote: payload.progressNote,
          status
        },
        include: this.detailInclude()
      });
    });

    return this.withDerived(updated);
  }

  async requestExtension(capaId: string, payload: ExtensionRequestDto, context: ServiceContext) {
    const capa = await this.getDetail(capaId, context);

    if (payload.requestedTargetDate <= capa.targetDate) {
      throw new AppError("Requested target date must be later than the current target date", StatusCodes.BAD_REQUEST, "CAPA_EXTENSION_DATE_INVALID");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.capaExtensionRequest.create({
        data: {
          capaId,
          requestedTargetDate: payload.requestedTargetDate,
          reason: payload.reason,
          requestedByUserId: context.actorUserId
        }
      });

      return tx.capa.update({
        where: { id: capaId },
        data: {
          status: CapaStatusEnum.EXTENSION_REQUESTED,
          lifecycleEvents: {
            create: {
              actorUserId: context.actorUserId,
              fromStatus: capa.status,
              toStatus: CapaStatusEnum.EXTENSION_REQUESTED,
              remarks: payload.reason
            }
          }
        },
        include: this.detailInclude()
      });
    });

    return this.withDerived(updated);
  }

  async approveExtension(capaId: string, requestId: string, payload: ExtensionApprovalDto, context: ServiceContext) {
    const capa = await this.getDetail(capaId, context);
    const extension = await this.prisma.capaExtensionRequest.findFirst({
      where: { id: requestId, capaId, status: CapaExtensionStatus.PENDING }
    });

    if (!extension) {
      throw new AppError("Pending extension request not found", StatusCodes.NOT_FOUND, "CAPA_EXTENSION_NOT_FOUND");
    }

    const targetStatus = payload.action === "APPROVE" ? CapaStatusEnum.EXTENSION_APPROVED : CapaStatusEnum.IN_PROGRESS;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.capaExtensionRequest.update({
        where: { id: requestId },
        data: {
          status: payload.action === "APPROVE" ? CapaExtensionStatus.APPROVED : CapaExtensionStatus.REJECTED,
          approvedByUserId: context.actorUserId,
          approvedAt: new Date(),
          approverRemarks: payload.approverRemarks
        }
      });

      return tx.capa.update({
        where: { id: capaId },
        data: {
          targetDate: payload.action === "APPROVE" ? extension.requestedTargetDate : capa.targetDate,
          status: targetStatus,
          lifecycleEvents: {
            create: {
              actorUserId: context.actorUserId,
              fromStatus: capa.status,
              toStatus: targetStatus,
              remarks: payload.approverRemarks
            }
          }
        },
        include: this.detailInclude()
      });
    });

    return this.withDerived(updated);
  }

  async submitClosure(capaId: string, payload: ClosureSubmissionDto, context: ServiceContext) {
    const capa = await this.getDetail(capaId, context);

    if (capa.completionPercent < 100) {
      throw new AppError("CAPA completion must be 100% before closure submission", StatusCodes.BAD_REQUEST, "CAPA_INCOMPLETE");
    }

    const updated = await this.prisma.capa.update({
      where: { id: capaId },
      data: {
        status: CapaStatusEnum.CLOSURE_SUBMITTED,
        closureSubmittedAt: new Date(),
        residualRiskAccepted: payload.residualRiskAccepted,
        residualRiskRemarks: payload.residualRiskRemarks ?? null,
        lifecycleEvents: {
          create: {
            actorUserId: context.actorUserId,
            fromStatus: capa.status,
            toStatus: CapaStatusEnum.CLOSURE_SUBMITTED,
            remarks: payload.remarks ?? null
          }
        }
      },
      include: this.detailInclude()
    });

    return this.withDerived(updated);
  }

  async validateClosure(capaId: string, payload: ValidationDto, context: ServiceContext) {
    const capa = await this.getDetail(capaId, context);

    if (capa.status !== CapaStatusEnum.CLOSURE_SUBMITTED) {
      throw new AppError("Only closure-submitted CAPA can be validated", StatusCodes.BAD_REQUEST, "CAPA_INVALID_STATUS");
    }

    const updated = await this.prisma.capa.update({
      where: { id: capaId },
      data: {
        status: CapaStatusEnum.VALIDATED,
        auditValidationRemarks: payload.auditValidationRemarks,
        auditValidatedByUserId: context.actorUserId,
        auditValidatedAt: new Date(),
        lifecycleEvents: {
          create: {
            actorUserId: context.actorUserId,
            fromStatus: capa.status,
            toStatus: CapaStatusEnum.VALIDATED,
            remarks: payload.auditValidationRemarks
          }
        }
      },
      include: this.detailInclude()
    });

    return this.withDerived(updated);
  }

  async close(capaId: string, payload: CloseCapaDto, context: ServiceContext) {
    const capa = await this.getDetail(capaId, context);

    if (!capa.auditValidatedAt || !capa.auditValidatedByUserId) {
      throw new AppError("CAPA cannot close without audit validation", StatusCodes.BAD_REQUEST, "CAPA_VALIDATION_REQUIRED");
    }

    if (capa.status !== CapaStatusEnum.VALIDATED) {
      throw new AppError("Only validated CAPA can be closed", StatusCodes.BAD_REQUEST, "CAPA_INVALID_STATUS");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const closed = await tx.capa.update({
        where: { id: capaId },
        data: {
          status: CapaStatusEnum.CLOSED,
          closedAt: new Date(),
          lifecycleEvents: {
            create: {
              actorUserId: context.actorUserId,
              fromStatus: capa.status,
              toStatus: CapaStatusEnum.CLOSED,
              remarks: payload.remarks ?? null
            }
          }
        },
        include: this.detailInclude()
      });

      await tx.observation.update({
        where: { id: capa.observationId },
        data: {
          status: ObservationStatus.CLOSED
        }
      });

      return closed;
    });

    return this.withDerived(updated);
  }

  async reopen(capaId: string, payload: CloseCapaDto, context: ServiceContext) {
    const capa = await this.getDetail(capaId, context);

    if (![CapaStatusEnum.CLOSED, CapaStatusEnum.VALIDATED].includes(capa.status)) {
      throw new AppError("CAPA cannot be reopened from the current status", StatusCodes.BAD_REQUEST, "CAPA_INVALID_STATUS");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const reopened = await tx.capa.update({
        where: { id: capaId },
        data: {
          status: CapaStatusEnum.REOPENED,
          reopenedAt: new Date(),
          closedAt: null,
          lifecycleEvents: {
            create: {
              actorUserId: context.actorUserId,
              fromStatus: capa.status,
              toStatus: CapaStatusEnum.REOPENED,
              remarks: payload.remarks ?? null
            }
          }
        },
        include: this.detailInclude()
      });

      await tx.observation.update({
        where: { id: capa.observationId },
        data: {
          status: ObservationStatus.REOPENED
        }
      });

      return reopened;
    });

    return this.withDerived(updated);
  }

  async getDashboard(context: ServiceContext, branchId?: string) {
    const where: Prisma.CapaWhereInput = {
      ...this.buildBranchWhere(context, branchId)
    };

    const capas = await this.prisma.capa.findMany({
      where,
      include: {
        linkedBranch: { select: { id: true, branchName: true } },
        actionOwner: { select: { id: true, fullName: true } },
        observation: { select: { id: true, severity: true, repeatFindingFlag: true, title: true } }
      }
    });

    const enriched = capas.map((item) => this.withDerived(item));
    const overdue = enriched.filter((item) => item.isOverdue);
    const ageingBuckets = {
      current: enriched.filter((item) => item.ageingDays <= 30).length,
      days31to60: enriched.filter((item) => item.ageingDays > 30 && item.ageingDays <= 60).length,
      days61to90: enriched.filter((item) => item.ageingDays > 60 && item.ageingDays <= 90).length,
      days90Plus: enriched.filter((item) => item.ageingDays > 90).length
    };

    return {
      totals: {
        total: enriched.length,
        overdue: overdue.length,
        highRisk: enriched.filter((item) => ["HIGH", "CRITICAL"].includes(item.observation.severity)).length,
        closureSubmitted: enriched.filter((item) => item.status === CapaStatusEnum.CLOSURE_SUBMITTED).length
      },
      ageing: ageingBuckets,
      ownerWisePendency: aggregateBy(enriched, (item) => item.actionOwner.fullName),
      branchWisePendency: aggregateBy(enriched, (item) => item.linkedBranch.branchName),
      highRiskTracker: enriched
        .filter((item) => ["HIGH", "CRITICAL"].includes(item.observation.severity) && item.status !== CapaStatusEnum.CLOSED)
        .sort((a, b) => b.ageingDays - a.ageingDays),
      overdueItems: overdue.sort((a, b) => b.ageingDays - a.ageingDays)
    };
  }

  private async assertOwner(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true }
    });

    if (!user || !user.isActive) {
      throw new AppError("CAPA owner is invalid or inactive", StatusCodes.BAD_REQUEST, "CAPA_OWNER_INVALID");
    }
  }

  private async generateCapaNo() {
    const year = new Date().getFullYear();
    const count = await this.prisma.capa.count();
    return `CAPA-${year}-${String(count + 1).padStart(5, "0")}`;
  }

  private assertBranchAccess(context: ServiceContext, branchId: string) {
    if (!context.hasAllBranchAccess && !context.actorBranchIds.includes(branchId)) {
      throw new AppError("Branch access denied", StatusCodes.FORBIDDEN, "BRANCH_SCOPE_FORBIDDEN", { branchId });
    }
  }

  private buildBranchWhere(context: ServiceContext, requestedBranchId?: string) {
    if (requestedBranchId) {
      this.assertBranchAccess(context, requestedBranchId);
    }

    if (context.hasAllBranchAccess) {
      return requestedBranchId ? { linkedBranchId: requestedBranchId } : {};
    }

    return {
      linkedBranchId: requestedBranchId ? requestedBranchId : { in: context.actorBranchIds }
    };
  }

  private withDerived<T extends { targetDate: Date; status: CapaStatus; observation: { repeatFindingFlag: boolean; severity: string }; linkedBranch: { branchName: string }; actionOwner: { fullName: string } }>(item: T) {
    const now = new Date();
    const ageingDays = Math.max(0, Math.floor((now.getTime() - item.targetDate.getTime()) / (1000 * 60 * 60 * 24)));
    const isOverdue = item.targetDate < now && ![CapaStatusEnum.CLOSED].includes(item.status);

    return {
      ...item,
      ageingDays,
      isOverdue,
      repeatNonComplianceDetected: item.observation.repeatFindingFlag
    };
  }

  private listInclude() {
    return {
      linkedBranch: { select: { id: true, branchCode: true, branchName: true } },
      actionOwner: { select: { id: true, fullName: true, email: true } },
      observation: {
        select: {
          id: true,
          observationNo: true,
          title: true,
          severity: true,
          repeatFindingFlag: true
        }
      },
      _count: { select: { progressUpdates: true, extensionRequests: true } }
    } satisfies Prisma.CapaInclude;
  }

  private detailInclude() {
    return {
      linkedBranch: true,
      actionOwner: { select: { id: true, fullName: true, email: true } },
      createdBy: { select: { id: true, fullName: true, email: true } },
      auditValidatedBy: { select: { id: true, fullName: true, email: true } },
      observation: {
        select: {
          id: true,
          observationNo: true,
          title: true,
          severity: true,
          repeatFindingFlag: true,
          linkedBranchId: true
        }
      },
      progressUpdates: {
        include: { createdBy: { select: { id: true, fullName: true } } },
        orderBy: { createdAt: "desc" }
      },
      extensionRequests: {
        include: {
          requestedBy: { select: { id: true, fullName: true } },
          approvedBy: { select: { id: true, fullName: true } }
        },
        orderBy: { createdAt: "desc" }
      },
      lifecycleEvents: {
        include: { actor: { select: { id: true, fullName: true, email: true } } },
        orderBy: { createdAt: "asc" }
      }
    } satisfies Prisma.CapaInclude;
  }
}

function aggregateBy<T>(items: T[], keySelector: (item: T) => string) {
  const result = new Map<string, number>();
  for (const item of items) {
    const key = keySelector(item);
    result.set(key, (result.get(key) ?? 0) + 1);
  }
  return Array.from(result.entries()).map(([label, count]) => ({ label, count }));
}
