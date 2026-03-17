import type { Prisma, PrismaClient } from "@prisma/client";
import {
  AnnualPlanItemStatus,
  AnnualPlanStatus,
  ChecklistStatus,
  EDPAuditAssignmentRole,
  EDPAuditFindingSeverity,
  EDPAuditFindingStatus,
  EDPAuditResponseStatus,
  EDPAuditStatus
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  AddEdpEvidenceDto,
  AddEdpFindingDto,
  AssignEdpAuditDto,
  CreateEdpAuditDto,
  EdpAuditQueryDto,
  SaveEdpResponsesDto,
  UpdateEdpAuditDto,
  UpdateEdpFindingStatusDto
} from "./edp-audit.validation";

type ServiceContext = {
  actorUserId: string;
  actorBranchIds: string[];
  hasAllBranchAccess: boolean;
};

export class EdpAuditService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: EdpAuditQueryDto, context: ServiceContext) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });

    const where: Prisma.EDPAuditExecutionWhereInput = {
      ...(query.search
        ? {
            OR: [
              { auditNo: { contains: query.search, mode: "insensitive" } },
              { title: { contains: query.search, mode: "insensitive" } },
              { branch: { branchName: { contains: query.search, mode: "insensitive" } } },
              { auditableUnit: { name: { contains: query.search, mode: "insensitive" } } }
            ]
          }
        : {}),
      ...(query.status ? { status: query.status } : {}),
      ...this.buildBranchWhere(context, query.branchId)
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.eDPAuditExecution.findMany({
        where,
        include: this.listInclude(),
        orderBy: [{ updatedAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.eDPAuditExecution.count({ where })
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

  async getDetail(auditId: string, context: ServiceContext) {
    const audit = await this.prisma.eDPAuditExecution.findUnique({
      where: { id: auditId },
      include: this.detailInclude()
    });

    if (!audit) {
      throw new AppError("EDP / IS audit not found", StatusCodes.NOT_FOUND, "EDP_AUDIT_NOT_FOUND");
    }

    this.assertBranchAccess(context, audit.branchId);
    return audit;
  }

  async createFromApprovedPlan(payload: CreateEdpAuditDto, context: ServiceContext) {
    const planItem = await this.prisma.annualAuditPlanItem.findUnique({
      where: { id: payload.annualPlanItemId },
      include: {
        annualAuditPlan: true,
        branch: true,
        auditableUnit: true
      }
    });

    if (!planItem) {
      throw new AppError("Approved plan item not found", StatusCodes.NOT_FOUND, "PLAN_ITEM_NOT_FOUND");
    }

    if (planItem.annualAuditPlan.status !== AnnualPlanStatus.APPROVED) {
      throw new AppError("Only approved plan items can start EDP / IS audits", StatusCodes.BAD_REQUEST, "PLAN_NOT_APPROVED");
    }

    if (!planItem.branchId) {
      throw new AppError("Plan item must be linked to a branch", StatusCodes.BAD_REQUEST, "PLAN_BRANCH_REQUIRED");
    }

    this.assertBranchAccess(context, planItem.branchId);

    const existing = await this.prisma.eDPAuditExecution.findUnique({
      where: { annualPlanItemId: payload.annualPlanItemId }
    });

    if (existing) {
      throw new AppError("EDP / IS audit already exists for this plan item", StatusCodes.CONFLICT, "EDP_AUDIT_EXISTS");
    }

    if (payload.checklistMasterId) {
      await this.assertChecklistAvailable(payload.checklistMasterId);
    }

    this.assertValidAssignments(payload.assignments);

    const auditNo = await this.generateAuditNo(planItem.branch?.branchCode ?? "IT");
    const shouldMarkAssigned = payload.assignments.length > 0;

    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.eDPAuditExecution.create({
        data: {
          auditNo,
          annualPlanItemId: payload.annualPlanItemId,
          branchId: planItem.branchId!,
          auditableUnitId: planItem.auditableUnitId,
          checklistMasterId: payload.checklistMasterId ?? null,
          title: payload.title,
          objective: payload.objective,
          scopeSummary: payload.scopeSummary,
          status: shouldMarkAssigned ? EDPAuditStatus.ASSIGNED : EDPAuditStatus.DRAFT,
          createdByUserId: context.actorUserId,
          assignedAt: shouldMarkAssigned ? new Date() : null,
          assignments: payload.assignments.length
            ? {
                create: payload.assignments.map((assignment) => ({
                  userId: assignment.userId,
                  assignmentRole: assignment.assignmentRole
                }))
              }
            : undefined
        },
        include: this.detailInclude()
      });

      await tx.annualAuditPlanItem.update({
        where: { id: planItem.id },
        data: {
          status: shouldMarkAssigned ? AnnualPlanItemStatus.IN_PROGRESS : planItem.status
        }
      });

      return audit;
    });
  }

  async updateDefinition(auditId: string, payload: UpdateEdpAuditDto, context: ServiceContext) {
    await this.getDetail(auditId, context);

    if (payload.checklistMasterId) {
      await this.assertChecklistAvailable(payload.checklistMasterId);
    }

    return this.prisma.eDPAuditExecution.update({
      where: { id: auditId },
      data: {
        title: payload.title,
        objective: payload.objective,
        scopeSummary: payload.scopeSummary,
        checklistMasterId: payload.checklistMasterId ?? undefined
      },
      include: this.detailInclude()
    });
  }

  async assign(auditId: string, payload: AssignEdpAuditDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);
    this.assertValidAssignments(payload.assignments);

    return this.prisma.$transaction(async (tx) => {
      await tx.eDPAuditAssignment.deleteMany({
        where: { edpAuditExecutionId: auditId }
      });

      return tx.eDPAuditExecution.update({
        where: { id: auditId },
        data: {
          status: audit.status === EDPAuditStatus.DRAFT ? EDPAuditStatus.ASSIGNED : audit.status,
          assignedAt: new Date(),
          assignments: {
            create: payload.assignments.map((assignment) => ({
              userId: assignment.userId,
              assignmentRole: assignment.assignmentRole
            }))
          }
        },
        include: this.detailInclude()
      });
    });
  }

  async start(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (!audit.checklistMasterId) {
      throw new AppError("Checklist version must be assigned before start", StatusCodes.BAD_REQUEST, "CHECKLIST_REQUIRED");
    }

    return this.prisma.eDPAuditExecution.update({
      where: { id: auditId },
      data: {
        status: EDPAuditStatus.IN_PROGRESS,
        startedAt: audit.startedAt ?? new Date()
      },
      include: this.detailInclude()
    });
  }

  async saveResponses(auditId: string, payload: SaveEdpResponsesDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (!audit.checklistMasterId) {
      throw new AppError("Checklist version is not assigned", StatusCodes.BAD_REQUEST, "CHECKLIST_REQUIRED");
    }

    const checklistItems = await this.prisma.checklistItem.findMany({
      where: { checklistMasterId: audit.checklistMasterId },
      select: { id: true, weight: true }
    });

    const itemMap = new Map(checklistItems.map((item) => [item.id, item]));

    for (const response of payload.responses) {
      const item = itemMap.get(response.checklistItemId);
      if (!item) {
        throw new AppError("Checklist item is not valid for this audit", StatusCodes.BAD_REQUEST, "CHECKLIST_ITEM_INVALID");
      }
      if (typeof response.scoreAwarded === "number" && response.scoreAwarded > item.weight) {
        throw new AppError("Score cannot exceed item weight", StatusCodes.BAD_REQUEST, "CHECKLIST_SCORE_INVALID");
      }
    }

    await this.prisma.$transaction(
      payload.responses.map((response) =>
        this.prisma.eDPAuditChecklistResponse.upsert({
          where: {
            edpAuditExecutionId_checklistItemId: {
              edpAuditExecutionId: auditId,
              checklistItemId: response.checklistItemId
            }
          },
          update: {
            responseValue: response.responseValue ?? null,
            complianceNarrative: response.complianceNarrative ?? null,
            scoreAwarded: response.scoreAwarded ?? null,
            status: response.status as EDPAuditResponseStatus,
            evidenceReference: response.evidenceReference ?? null,
            respondedByUserId: context.actorUserId
          },
          create: {
            edpAuditExecutionId: auditId,
            checklistItemId: response.checklistItemId,
            responseValue: response.responseValue ?? null,
            complianceNarrative: response.complianceNarrative ?? null,
            scoreAwarded: response.scoreAwarded ?? null,
            status: response.status as EDPAuditResponseStatus,
            evidenceReference: response.evidenceReference ?? null,
            respondedByUserId: context.actorUserId
          }
        })
      )
    );

    await this.recalculateScore(auditId, audit.checklistMasterId);
    return this.getDetail(auditId, context);
  }

  async addEvidence(auditId: string, payload: AddEdpEvidenceDto, context: ServiceContext) {
    await this.getDetail(auditId, context);

    return this.prisma.eDPAuditEvidence.create({
      data: {
        edpAuditExecutionId: auditId,
        title: payload.title,
        evidenceType: payload.evidenceType,
        fileReference: payload.fileReference,
        linkedChecklistItemId: payload.linkedChecklistItemId ?? null,
        linkedFindingId: payload.linkedFindingId ?? null,
        uploadedByUserId: context.actorUserId
      }
    });
  }

  async addFinding(auditId: string, payload: AddEdpFindingDto, context: ServiceContext) {
    await this.getDetail(auditId, context);

    return this.prisma.eDPAuditFinding.create({
      data: {
        edpAuditExecutionId: auditId,
        title: payload.title,
        domainArea: payload.domainArea,
        observationText: payload.observationText,
        severity: payload.severity as EDPAuditFindingSeverity,
        recommendation: payload.recommendation,
        status: EDPAuditFindingStatus.DRAFT,
        raisedByUserId: context.actorUserId
      }
    });
  }

  async updateFindingStatus(auditId: string, findingId: string, payload: UpdateEdpFindingStatusDto, context: ServiceContext) {
    await this.getDetail(auditId, context);

    const finding = await this.prisma.eDPAuditFinding.findFirst({
      where: {
        id: findingId,
        edpAuditExecutionId: auditId
      }
    });

    if (!finding) {
      throw new AppError("EDP finding not found", StatusCodes.NOT_FOUND, "EDP_FINDING_NOT_FOUND");
    }

    return this.prisma.eDPAuditFinding.update({
      where: { id: findingId },
      data: {
        status: payload.status as EDPAuditFindingStatus
      }
    });
  }

  async submitForReview(auditId: string, context: ServiceContext) {
    await this.getDetail(auditId, context);

    return this.prisma.eDPAuditExecution.update({
      where: { id: auditId },
      data: {
        status: EDPAuditStatus.UNDER_REVIEW,
        reviewSubmittedAt: new Date()
      },
      include: this.detailInclude()
    });
  }

  async finalize(auditId: string, context: ServiceContext) {
    await this.getDetail(auditId, context);

    await this.prisma.eDPAuditFinding.updateMany({
      where: {
        edpAuditExecutionId: auditId,
        status: {
          in: [EDPAuditFindingStatus.DRAFT, EDPAuditFindingStatus.OPEN, EDPAuditFindingStatus.UNDER_REVIEW]
        }
      },
      data: { status: EDPAuditFindingStatus.FINALIZED }
    });

    return this.prisma.eDPAuditExecution.update({
      where: { id: auditId },
      data: {
        status: EDPAuditStatus.FINALIZED,
        finalizedAt: new Date()
      },
      include: this.detailInclude()
    });
  }

  async issue(auditId: string, context: ServiceContext) {
    await this.getDetail(auditId, context);

    return this.prisma.eDPAuditExecution.update({
      where: { id: auditId },
      data: {
        status: EDPAuditStatus.ISSUED,
        issuedAt: new Date()
      },
      include: this.detailInclude()
    });
  }

  async close(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);
    const openFindings = audit.findings.filter((finding) => finding.status !== EDPAuditFindingStatus.CLOSED);

    if (openFindings.length > 0) {
      throw new AppError("All findings must be closed before audit closure", StatusCodes.BAD_REQUEST, "EDP_FINDINGS_OPEN");
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.eDPAuditExecution.update({
        where: { id: auditId },
        data: {
          status: EDPAuditStatus.CLOSED,
          closedAt: new Date()
        },
        include: this.detailInclude()
      });

      await tx.annualAuditPlanItem.update({
        where: { id: audit.annualPlanItemId },
        data: { status: AnnualPlanItemStatus.COMPLETED }
      });

      return updated;
    });
  }

  async reopen(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.eDPAuditExecution.update({
        where: { id: auditId },
        data: {
          status: EDPAuditStatus.REOPENED,
          reopenedAt: new Date(),
          closedAt: null
        },
        include: this.detailInclude()
      });

      await tx.annualAuditPlanItem.update({
        where: { id: audit.annualPlanItemId },
        data: { status: AnnualPlanItemStatus.IN_PROGRESS }
      });

      return updated;
    });
  }

  private async recalculateScore(auditId: string, checklistMasterId: string) {
    const [responses, items] = await this.prisma.$transaction([
      this.prisma.eDPAuditChecklistResponse.findMany({
        where: { edpAuditExecutionId: auditId },
        select: { scoreAwarded: true }
      }),
      this.prisma.checklistItem.findMany({
        where: { checklistMasterId },
        select: { weight: true }
      })
    ]);

    const maxWeight = items.reduce((sum, item) => sum + item.weight, 0);
    const awardedScore = responses.reduce((sum, response) => sum + (response.scoreAwarded ?? 0), 0);
    const scorePercent = maxWeight > 0 ? Number(((awardedScore / maxWeight) * 100).toFixed(2)) : 0;

    await this.prisma.eDPAuditExecution.update({
      where: { id: auditId },
      data: { scorePercent }
    });
  }

  private async assertChecklistAvailable(checklistMasterId: string) {
    const checklist = await this.prisma.checklistMaster.findUnique({
      where: { id: checklistMasterId }
    });

    if (!checklist || checklist.status !== ChecklistStatus.PUBLISHED) {
      throw new AppError("Only published checklist versions can be assigned", StatusCodes.BAD_REQUEST, "CHECKLIST_NOT_PUBLISHED");
    }
  }

  private assertValidAssignments(assignments: AssignEdpAuditDto["assignments"]) {
    const uniqueAssignments = new Set(assignments.map((item) => `${item.userId}:${item.assignmentRole}`));

    if (uniqueAssignments.size !== assignments.length) {
      throw new AppError("Duplicate assignments are not allowed", StatusCodes.BAD_REQUEST, "EDP_ASSIGNMENT_DUPLICATE");
    }

    if (assignments.length > 0) {
      const hasReviewer = assignments.some((item) => item.assignmentRole === EDPAuditAssignmentRole.REVIEWER);
      const hasAuditor = assignments.some((item) =>
        [EDPAuditAssignmentRole.LEAD_AUDITOR, EDPAuditAssignmentRole.AUDITOR].includes(item.assignmentRole)
      );

      if (!hasReviewer || !hasAuditor) {
        throw new AppError("Assignments must include at least one auditor and one reviewer", StatusCodes.BAD_REQUEST, "EDP_ASSIGNMENT_INCOMPLETE");
      }
    }
  }

  private assertBranchAccess(context: ServiceContext, branchId: string) {
    if (!context.hasAllBranchAccess && !context.actorBranchIds.includes(branchId)) {
      throw new AppError("Branch access denied", StatusCodes.FORBIDDEN, "BRANCH_SCOPE_FORBIDDEN", { branchId });
    }
  }

  private buildBranchWhere(context: ServiceContext, requestedBranchId?: string) {
    if (context.hasAllBranchAccess) {
      return requestedBranchId ? { branchId: requestedBranchId } : {};
    }

    return {
      branchId: requestedBranchId ? requestedBranchId : { in: context.actorBranchIds }
    };
  }

  private async generateAuditNo(branchCode: string) {
    const year = new Date().getFullYear();
    const count = await this.prisma.eDPAuditExecution.count();
    return `EDP-${year}-${branchCode}-${String(count + 1).padStart(4, "0")}`;
  }

  private listInclude() {
    return {
      branch: true,
      auditableUnit: true,
      checklistMaster: {
        select: { id: true, checklistCode: true, version: true, title: true }
      },
      assignments: {
        include: {
          user: { select: { id: true, fullName: true, email: true } }
        }
      },
      _count: {
        select: {
          checklistResponses: true,
          findings: true,
          evidenceItems: true
        }
      }
    } satisfies Prisma.EDPAuditExecutionInclude;
  }

  private detailInclude() {
    return {
      branch: true,
      auditableUnit: true,
      annualPlanItem: {
        include: { annualAuditPlan: true }
      },
      checklistMaster: {
        include: {
          items: { orderBy: { displayOrder: "asc" } }
        }
      },
      assignments: {
        include: {
          user: { select: { id: true, fullName: true, email: true } }
        },
        orderBy: { assignedAt: "asc" }
      },
      checklistResponses: {
        include: {
          checklistItem: true,
          respondedBy: { select: { id: true, fullName: true } }
        },
        orderBy: { checklistItem: { displayOrder: "asc" } }
      },
      evidenceItems: {
        include: {
          uploadedBy: { select: { id: true, fullName: true } }
        },
        orderBy: { createdAt: "desc" }
      },
      findings: {
        include: {
          raisedBy: { select: { id: true, fullName: true } }
        },
        orderBy: [{ severity: "desc" }, { createdAt: "desc" }]
      }
    } satisfies Prisma.EDPAuditExecutionInclude;
  }
}
