import type { ObservationStatus, Prisma, PrismaClient } from "@prisma/client";
import { ObservationSeverity, ObservationStatus as ObservationStatusEnum } from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  CreateObservationDto,
  ManagementResponseDto,
  ObservationQueryDto,
  ReviewerRemarksDto,
  TransitionRemarksDto,
  UpdateObservationDto
} from "./observation.validation";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
  actorBranchIds: string[];
  hasAllBranchAccess: boolean;
};

const editableStatuses: ObservationStatus[] = [ObservationStatusEnum.DRAFT, ObservationStatusEnum.REOPENED];

export class ObservationService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: ObservationQueryDto, context: ServiceContext) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });

    const where: Prisma.ObservationWhereInput = {
      ...(query.search
        ? {
            OR: [
              { observationNo: { contains: query.search, mode: "insensitive" } },
              { title: { contains: query.search, mode: "insensitive" } },
              { department: { contains: query.search, mode: "insensitive" } },
              { linkedBranch: { branchName: { contains: query.search, mode: "insensitive" } } }
            ]
          }
        : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.severity ? { severity: query.severity as ObservationSeverity } : {}),
      ...(query.ownerUserId ? { ownerUserId: query.ownerUserId } : {}),
      ...(query.internalAuditExecutionId ? { internalAuditExecutionId: query.internalAuditExecutionId } : {}),
      ...(query.edpAuditExecutionId ? { edpAuditExecutionId: query.edpAuditExecutionId } : {}),
      ...this.buildBranchWhere(context, query.branchId)
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.observation.findMany({
        where,
        include: this.listInclude(),
        orderBy: [{ updatedAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.observation.count({ where })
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

  async getDetail(observationId: string, context: ServiceContext) {
    const observation = await this.prisma.observation.findUnique({
      where: { id: observationId },
      include: this.detailInclude()
    });

    if (!observation) {
      throw new AppError("Observation not found", StatusCodes.NOT_FOUND, "OBSERVATION_NOT_FOUND");
    }

    this.assertBranchAccess(context, observation.linkedBranchId);
    return observation;
  }

  async create(payload: CreateObservationDto, context: ServiceContext) {
    await this.assertLinkedEntities(payload, context);

    const observationNo = await this.generateObservationNo();

    return this.prisma.observation.create({
      data: {
        observationNo,
        title: payload.title,
        description: payload.description,
        observation: payload.observation,
        criteria: payload.criteria,
        condition: payload.condition,
        cause: payload.cause ?? null,
        effectRiskImplication: payload.effectRiskImplication,
        recommendation: payload.recommendation,
        severity: payload.severity,
        department: payload.department,
        ownerUserId: payload.ownerUserId,
        dueDate: payload.dueDate,
        linkedBranchId: payload.linkedBranchId,
        internalAuditExecutionId: payload.internalAuditExecutionId ?? null,
        edpAuditExecutionId: payload.edpAuditExecutionId ?? null,
        linkedChecklistItemId: payload.linkedChecklistItemId ?? null,
        linkedRegulatoryReferences: payload.linkedRegulatoryReferences,
        linkedPolicyReferences: payload.linkedPolicyReferences,
        linkedEvidenceReferences: payload.linkedEvidenceReferences,
        repeatFindingFlag: payload.repeatFindingFlag,
        residualRisk: payload.residualRisk ?? null,
        createdByUserId: context.actorUserId,
        lifecycleEvents: {
          create: {
            actorUserId: context.actorUserId,
            toStatus: ObservationStatusEnum.DRAFT,
            remarks: "Observation drafted"
          }
        }
      },
      include: this.detailInclude()
    });
  }

  async update(observationId: string, payload: UpdateObservationDto, context: ServiceContext) {
    const existing = await this.getDetail(observationId, context);

    if (!editableStatuses.includes(existing.status)) {
      throw new AppError(
        "Only draft or reopened observations can be edited",
        StatusCodes.BAD_REQUEST,
        "OBSERVATION_LOCKED"
      );
    }

    const mergedPayload = {
      title: payload.title ?? existing.title,
      description: payload.description ?? existing.description,
      observation: payload.observation ?? existing.observation,
      criteria: payload.criteria ?? existing.criteria,
      condition: payload.condition ?? existing.condition,
      cause: payload.cause === undefined ? existing.cause : payload.cause,
      effectRiskImplication: payload.effectRiskImplication ?? existing.effectRiskImplication,
      recommendation: payload.recommendation ?? existing.recommendation,
      severity: payload.severity ?? existing.severity,
      department: payload.department ?? existing.department,
      ownerUserId: payload.ownerUserId ?? existing.ownerUserId ?? "",
      dueDate: payload.dueDate ?? existing.dueDate,
      linkedBranchId: payload.linkedBranchId ?? existing.linkedBranchId,
      internalAuditExecutionId:
        payload.internalAuditExecutionId === undefined
          ? existing.internalAuditExecutionId
          : payload.internalAuditExecutionId,
      edpAuditExecutionId:
        payload.edpAuditExecutionId === undefined ? existing.edpAuditExecutionId : payload.edpAuditExecutionId,
      linkedChecklistItemId:
        payload.linkedChecklistItemId === undefined ? existing.linkedChecklistItemId : payload.linkedChecklistItemId,
      linkedRegulatoryReferences: payload.linkedRegulatoryReferences ?? existing.linkedRegulatoryReferences,
      linkedPolicyReferences: payload.linkedPolicyReferences ?? existing.linkedPolicyReferences,
      linkedEvidenceReferences: payload.linkedEvidenceReferences ?? existing.linkedEvidenceReferences,
      repeatFindingFlag: payload.repeatFindingFlag ?? existing.repeatFindingFlag,
      residualRisk: payload.residualRisk === undefined ? existing.residualRisk : payload.residualRisk
    } satisfies CreateObservationDto;

    await this.assertLinkedEntities(mergedPayload, context);

    return this.prisma.observation.update({
      where: { id: observationId },
      data: {
        ...mergedPayload,
        internalAuditExecutionId: mergedPayload.internalAuditExecutionId ?? null,
        edpAuditExecutionId: mergedPayload.edpAuditExecutionId ?? null,
        linkedChecklistItemId: mergedPayload.linkedChecklistItemId ?? null,
        cause: mergedPayload.cause ?? null,
        residualRisk: mergedPayload.residualRisk ?? null
      },
      include: this.detailInclude()
    });
  }

  async addReviewerRemarks(observationId: string, payload: ReviewerRemarksDto, context: ServiceContext) {
    await this.getDetail(observationId, context);

    return this.prisma.observation.update({
      where: { id: observationId },
      data: {
        reviewerRemarks: payload.reviewerRemarks
      },
      include: this.detailInclude()
    });
  }

  async submitReview(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.REVIEWED,
      [ObservationStatusEnum.DRAFT, ObservationStatusEnum.REOPENED],
      context,
      payload.remarks,
      {
        reviewerRemarks: payload.remarks ?? undefined,
        reviewedByUserId: context.actorUserId,
        reviewedAt: new Date()
      }
    );
  }

  async approve(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.APPROVED,
      [ObservationStatusEnum.REVIEWED],
      context,
      payload.remarks,
      {
        approvedByUserId: context.actorUserId,
        approvedAt: new Date()
      }
    );
  }

  async issue(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.ISSUED,
      [ObservationStatusEnum.APPROVED],
      context,
      payload.remarks,
      {
        issuedByUserId: context.actorUserId,
        issuedAt: new Date()
      }
    );
  }

  async recordManagementResponse(
    observationId: string,
    payload: ManagementResponseDto,
    context: ServiceContext
  ) {
    return this.transition(
      observationId,
      ObservationStatusEnum.RESPONSE_RECEIVED,
      [ObservationStatusEnum.ISSUED, ObservationStatusEnum.REOPENED],
      context,
      "Management response received",
      {
        managementResponse: payload.managementResponse,
        managementResponseAt: new Date(),
        managementRespondedByUserId: context.actorUserId
      }
    );
  }

  async accept(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.ACCEPTED,
      [ObservationStatusEnum.RESPONSE_RECEIVED],
      context,
      payload.remarks
    );
  }

  async startCapa(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.CAPA_IN_PROGRESS,
      [ObservationStatusEnum.ACCEPTED, ObservationStatusEnum.RESPONSE_RECEIVED],
      context,
      payload.remarks
    );
  }

  async submitClosure(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.CLOSURE_SUBMITTED,
      [ObservationStatusEnum.CAPA_IN_PROGRESS, ObservationStatusEnum.ACCEPTED],
      context,
      payload.remarks
    );
  }

  async verify(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.VERIFIED,
      [ObservationStatusEnum.CLOSURE_SUBMITTED],
      context,
      payload.remarks,
      {
        verificationNotes: payload.remarks ?? null,
        verifiedByUserId: context.actorUserId,
        verifiedAt: new Date()
      }
    );
  }

  async close(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.CLOSED,
      [ObservationStatusEnum.VERIFIED],
      context,
      payload.remarks,
      {
        closedAt: new Date()
      }
    );
  }

  async reopen(observationId: string, payload: TransitionRemarksDto, context: ServiceContext) {
    return this.transition(
      observationId,
      ObservationStatusEnum.REOPENED,
      [
        ObservationStatusEnum.CLOSED,
        ObservationStatusEnum.ISSUED,
        ObservationStatusEnum.ACCEPTED,
        ObservationStatusEnum.VERIFIED
      ],
      context,
      payload.remarks,
      {
        reopenedAt: new Date(),
        closedAt: null
      }
    );
  }

  private async transition(
    observationId: string,
    toStatus: ObservationStatus,
    allowedFrom: ObservationStatus[],
    context: ServiceContext,
    remarks?: string,
    extraData?: Prisma.ObservationUpdateInput
  ) {
    const existing = await this.getDetail(observationId, context);

    if (!allowedFrom.includes(existing.status)) {
      throw new AppError(
        `Observation cannot move from ${existing.status} to ${toStatus}`,
        StatusCodes.BAD_REQUEST,
        "OBSERVATION_INVALID_STATUS"
      );
    }

    return this.prisma.observation.update({
      where: { id: observationId },
      data: {
        status: toStatus,
        ...(extraData ?? {}),
        lifecycleEvents: {
          create: {
            actorUserId: context.actorUserId,
            fromStatus: existing.status,
            toStatus,
            remarks: remarks ?? null
          }
        }
      },
      include: this.detailInclude()
    });
  }

  private async assertLinkedEntities(payload: CreateObservationDto, context: ServiceContext) {
    this.assertBranchAccess(context, payload.linkedBranchId);

    const [branch, owner] = await this.prisma.$transaction([
      this.prisma.branch.findUnique({
        where: { id: payload.linkedBranchId },
        select: { id: true }
      }),
      this.prisma.user.findUnique({
        where: { id: payload.ownerUserId },
        select: { id: true, isActive: true }
      })
    ]);

    if (!branch) {
      throw new AppError("Linked branch not found", StatusCodes.NOT_FOUND, "OBSERVATION_BRANCH_NOT_FOUND");
    }

    if (!owner || !owner.isActive) {
      throw new AppError("Observation owner is invalid or inactive", StatusCodes.BAD_REQUEST, "OBSERVATION_OWNER_INVALID");
    }

    if (payload.internalAuditExecutionId) {
      const internalAudit = await this.prisma.internalAuditExecution.findUnique({
        where: { id: payload.internalAuditExecutionId },
        select: { id: true, branchId: true, checklistMasterId: true }
      });

      if (!internalAudit) {
        throw new AppError("Linked internal audit not found", StatusCodes.NOT_FOUND, "OBSERVATION_INTERNAL_AUDIT_NOT_FOUND");
      }

      if (internalAudit.branchId !== payload.linkedBranchId) {
        throw new AppError(
          "Linked branch must match the internal audit branch",
          StatusCodes.BAD_REQUEST,
          "OBSERVATION_BRANCH_AUDIT_MISMATCH"
        );
      }

      if (payload.linkedChecklistItemId) {
        await this.assertChecklistItemForChecklist(payload.linkedChecklistItemId, internalAudit.checklistMasterId);
      }
    }

    if (payload.edpAuditExecutionId) {
      const edpAudit = await this.prisma.edpAuditExecution.findUnique({
        where: { id: payload.edpAuditExecutionId },
        select: { id: true, branchId: true, checklistMasterId: true }
      });

      if (!edpAudit) {
        throw new AppError("Linked EDP audit not found", StatusCodes.NOT_FOUND, "OBSERVATION_EDP_AUDIT_NOT_FOUND");
      }

      if (edpAudit.branchId !== payload.linkedBranchId) {
        throw new AppError(
          "Linked branch must match the EDP audit branch",
          StatusCodes.BAD_REQUEST,
          "OBSERVATION_BRANCH_AUDIT_MISMATCH"
        );
      }

      if (payload.linkedChecklistItemId) {
        await this.assertChecklistItemForChecklist(payload.linkedChecklistItemId, edpAudit.checklistMasterId);
      }
    }

    if (!payload.internalAuditExecutionId && !payload.edpAuditExecutionId && payload.linkedChecklistItemId) {
      const checklistItem = await this.prisma.checklistItem.findUnique({
        where: { id: payload.linkedChecklistItemId },
        select: { id: true }
      });

      if (!checklistItem) {
        throw new AppError("Linked checklist item not found", StatusCodes.NOT_FOUND, "OBSERVATION_CHECKLIST_ITEM_NOT_FOUND");
      }
    }
  }

  private async assertChecklistItemForChecklist(checklistItemId: string, checklistMasterId: string | null) {
    if (!checklistMasterId) {
      throw new AppError(
        "Linked audit does not have an assigned checklist version",
        StatusCodes.BAD_REQUEST,
        "OBSERVATION_CHECKLIST_NOT_ASSIGNED"
      );
    }

    const checklistItem = await this.prisma.checklistItem.findFirst({
      where: {
        id: checklistItemId,
        checklistMasterId
      },
      select: { id: true }
    });

    if (!checklistItem) {
      throw new AppError(
        "Linked checklist item does not belong to the selected audit checklist",
        StatusCodes.BAD_REQUEST,
        "OBSERVATION_CHECKLIST_ITEM_INVALID"
      );
    }
  }

  private async generateObservationNo() {
    const year = new Date().getFullYear();
    const count = await this.prisma.observation.count();
    return `OBS-${year}-${String(count + 1).padStart(5, "0")}`;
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
      linkedBranchId: requestedBranchId
        ? requestedBranchId
        : {
            in: context.actorBranchIds
          }
    };
  }

  private listInclude() {
    return {
      linkedBranch: {
        select: { id: true, branchCode: true, branchName: true }
      },
      owner: {
        select: { id: true, fullName: true, email: true }
      },
      internalAuditExecution: {
        select: { id: true, auditNo: true, title: true }
      },
      edpAuditExecution: {
        select: { id: true, auditNo: true, title: true }
      },
      linkedChecklistItem: {
        select: { id: true, itemCode: true, itemText: true }
      },
      _count: {
        select: { lifecycleEvents: true }
      }
    } satisfies Prisma.ObservationInclude;
  }

  private detailInclude() {
    return {
      linkedBranch: true,
      owner: {
        select: { id: true, fullName: true, email: true }
      },
      createdBy: {
        select: { id: true, fullName: true, email: true }
      },
      reviewedBy: {
        select: { id: true, fullName: true }
      },
      approvedBy: {
        select: { id: true, fullName: true }
      },
      issuedBy: {
        select: { id: true, fullName: true }
      },
      managementRespondedBy: {
        select: { id: true, fullName: true }
      },
      verifiedBy: {
        select: { id: true, fullName: true }
      },
      internalAuditExecution: {
        select: { id: true, auditNo: true, title: true, status: true }
      },
      edpAuditExecution: {
        select: { id: true, auditNo: true, title: true, status: true }
      },
      linkedChecklistItem: {
        select: { id: true, itemCode: true, itemText: true, sectionName: true }
      },
      lifecycleEvents: {
        include: {
          actor: {
            select: { id: true, fullName: true, email: true }
          }
        },
        orderBy: { createdAt: "asc" }
      }
    } satisfies Prisma.ObservationInclude;
  }
}
