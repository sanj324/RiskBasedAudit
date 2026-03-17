import type { Prisma, PrismaClient } from "@prisma/client";
import {
  AnnualPlanItemStatus,
  AnnualPlanStatus,
  ChecklistStatus,
  InternalAuditAssignmentRole,
  InternalAuditIssueStatus,
  InternalAuditResponseStatus,
  InternalAuditStatus
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  AssignInternalAuditDto,
  ClarificationDto,
  CloseIssueDto,
  CreateInternalAuditDto,
  InternalAuditQueryDto,
  IssueDraftDto,
  ManagementResponseDto,
  ReviewerNoteDto,
  SampleTestDto,
  SaveChecklistResponsesDto,
  UpdateInternalAuditDto,
  WorkingPaperDto
} from "./internal-audit.validation";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
  actorBranchIds: string[];
  hasAllBranchAccess: boolean;
};

export class InternalAuditService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: InternalAuditQueryDto, context: ServiceContext) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });

    const where: Prisma.InternalAuditExecutionWhereInput = {
      ...(query.search
        ? {
            OR: [
              { auditNo: { contains: query.search, mode: "insensitive" } },
              { title: { contains: query.search, mode: "insensitive" } },
              { auditableUnit: { name: { contains: query.search, mode: "insensitive" } } },
              { branch: { branchName: { contains: query.search, mode: "insensitive" } } }
            ]
          }
        : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
      ...this.buildBranchWhere(context, query.branchId)
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.internalAuditExecution.findMany({
        where,
        include: this.auditListInclude(),
        orderBy: [{ updatedAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.internalAuditExecution.count({ where })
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
    const audit = await this.prisma.internalAuditExecution.findUnique({
      where: { id: auditId },
      include: this.auditDetailInclude()
    });

    if (!audit) {
      throw new AppError("Internal audit not found", StatusCodes.NOT_FOUND, "INTERNAL_AUDIT_NOT_FOUND");
    }

    this.assertBranchAccess(context, audit.branchId);
    return audit;
  }

  async createFromApprovedPlan(payload: CreateInternalAuditDto, context: ServiceContext) {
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
      throw new AppError(
        "Internal audits can be created only from approved plans",
        StatusCodes.BAD_REQUEST,
        "PLAN_NOT_APPROVED"
      );
    }

    if (!planItem.branchId) {
      throw new AppError("Plan item must be mapped to a branch", StatusCodes.BAD_REQUEST, "PLAN_BRANCH_REQUIRED");
    }

    this.assertBranchAccess(context, planItem.branchId);

    const existingAudit = await this.prisma.internalAuditExecution.findUnique({
      where: { annualPlanItemId: payload.annualPlanItemId }
    });

    if (existingAudit) {
      throw new AppError(
        "An internal audit already exists for this approved plan item",
        StatusCodes.CONFLICT,
        "INTERNAL_AUDIT_ALREADY_EXISTS"
      );
    }

    if (payload.checklistMasterId) {
      await this.assertChecklistAvailable(payload.checklistMasterId);
    }

    this.assertValidAssignments(payload.assignments);

    const auditNo = await this.generateAuditNo(planItem.branch?.branchCode ?? "UNK");
    const shouldMarkAssigned = payload.assignments.length > 0;

    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.internalAuditExecution.create({
        data: {
          auditNo,
          annualPlanItemId: payload.annualPlanItemId,
          branchId: planItem.branchId!,
          auditableUnitId: planItem.auditableUnitId,
          checklistMasterId: payload.checklistMasterId ?? null,
          title: payload.title,
          objective: payload.objective,
          scopeSummary: payload.scopeSummary,
          status: shouldMarkAssigned ? InternalAuditStatus.ASSIGNED : InternalAuditStatus.DRAFT,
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
        include: this.auditDetailInclude()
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

  async updateDefinition(auditId: string, payload: UpdateInternalAuditDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (
      [InternalAuditStatus.FINALIZED, InternalAuditStatus.ISSUED, InternalAuditStatus.CLOSED].includes(
        audit.status
      )
    ) {
      throw new AppError("Finalized or closed audits cannot be edited", StatusCodes.BAD_REQUEST, "AUDIT_LOCKED");
    }

    if (payload.checklistMasterId) {
      await this.assertChecklistAvailable(payload.checklistMasterId);
    }

    return this.prisma.internalAuditExecution.update({
      where: { id: auditId },
      data: {
        title: payload.title,
        objective: payload.objective,
        scopeSummary: payload.scopeSummary,
        checklistMasterId: payload.checklistMasterId ?? undefined
      },
      include: this.auditDetailInclude()
    });
  }

  async assign(auditId: string, payload: AssignInternalAuditDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if ([InternalAuditStatus.FINALIZED, InternalAuditStatus.ISSUED, InternalAuditStatus.CLOSED].includes(audit.status)) {
      throw new AppError("Assignments cannot be changed at this stage", StatusCodes.BAD_REQUEST, "AUDIT_ASSIGNMENT_LOCKED");
    }

    this.assertValidAssignments(payload.assignments);

    return this.prisma.$transaction(async (tx) => {
      await tx.internalAuditAssignment.deleteMany({
        where: { internalAuditExecutionId: auditId }
      });

      return tx.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          status:
            audit.status === InternalAuditStatus.DRAFT ? InternalAuditStatus.ASSIGNED : audit.status,
          assignedAt: new Date(),
          assignments: {
            create: payload.assignments.map((assignment) => ({
              userId: assignment.userId,
              assignmentRole: assignment.assignmentRole
            }))
          }
        },
        include: this.auditDetailInclude()
      });
    });
  }

  async start(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (!audit.checklistMasterId) {
      throw new AppError("Assign a checklist version before starting fieldwork", StatusCodes.BAD_REQUEST, "CHECKLIST_REQUIRED");
    }

    if (
      ![
        InternalAuditStatus.DRAFT,
        InternalAuditStatus.ASSIGNED,
        InternalAuditStatus.REOPENED,
        InternalAuditStatus.CLARIFICATION_REQUIRED
      ].includes(audit.status)
    ) {
      throw new AppError("Audit cannot be started from the current status", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    const hasAuditor = audit.assignments.some((item) =>
      [InternalAuditAssignmentRole.LEAD_AUDITOR, InternalAuditAssignmentRole.AUDITOR].includes(item.assignmentRole)
    );

    if (!hasAuditor) {
      throw new AppError("At least one auditor assignment is required", StatusCodes.BAD_REQUEST, "AUDITOR_ASSIGNMENT_REQUIRED");
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedAudit = await tx.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          status: InternalAuditStatus.IN_PROGRESS,
          startedAt: audit.startedAt ?? new Date()
        },
        include: this.auditDetailInclude()
      });

      await tx.annualAuditPlanItem.update({
        where: { id: audit.annualPlanItemId },
        data: {
          status: AnnualPlanItemStatus.IN_PROGRESS
        }
      });

      return updatedAudit;
    });
  }

  async saveChecklistResponses(auditId: string, payload: SaveChecklistResponsesDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (!audit.checklistMasterId) {
      throw new AppError("Checklist version is not assigned", StatusCodes.BAD_REQUEST, "CHECKLIST_REQUIRED");
    }

    if (
      ![
        InternalAuditStatus.IN_PROGRESS,
        InternalAuditStatus.CLARIFICATION_REQUIRED,
        InternalAuditStatus.UNDER_REVIEW
      ].includes(audit.status)
    ) {
      throw new AppError("Checklist responses cannot be updated at this stage", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    const checklistItems = await this.prisma.checklistItem.findMany({
      where: { checklistMasterId: audit.checklistMasterId },
      select: { id: true, weight: true }
    });

    const itemMap = new Map(checklistItems.map((item) => [item.id, item]));

    for (const response of payload.responses) {
      const checklistItem = itemMap.get(response.checklistItemId);

      if (!checklistItem) {
        throw new AppError("Checklist response item does not belong to the assigned checklist", StatusCodes.BAD_REQUEST, "CHECKLIST_ITEM_INVALID");
      }

      if (typeof response.scoreAwarded === "number" && response.scoreAwarded > checklistItem.weight) {
        throw new AppError(
          "Score awarded cannot exceed configured checklist item weight",
          StatusCodes.BAD_REQUEST,
          "CHECKLIST_SCORE_INVALID"
        );
      }
    }

    await this.prisma.$transaction(
      payload.responses.map((response) =>
        this.prisma.internalAuditChecklistResponse.upsert({
          where: {
            internalAuditExecutionId_checklistItemId: {
              internalAuditExecutionId: auditId,
              checklistItemId: response.checklistItemId
            }
          },
          update: {
            responseValue: response.responseValue ?? null,
            complianceNarrative: response.complianceNarrative ?? null,
            scoreAwarded: response.scoreAwarded ?? null,
            status: response.status as InternalAuditResponseStatus,
            reviewerRemarks: response.reviewerRemarks ?? null,
            respondedByUserId: context.actorUserId
          },
          create: {
            internalAuditExecutionId: auditId,
            checklistItemId: response.checklistItemId,
            responseValue: response.responseValue ?? null,
            complianceNarrative: response.complianceNarrative ?? null,
            scoreAwarded: response.scoreAwarded ?? null,
            status: response.status as InternalAuditResponseStatus,
            reviewerRemarks: response.reviewerRemarks ?? null,
            respondedByUserId: context.actorUserId
          }
        })
      )
    );

    return this.getDetail(auditId, context);
  }

  async addWorkingPaper(auditId: string, payload: WorkingPaperDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);
    this.assertFieldworkStage(audit.status);

    return this.prisma.internalAuditWorkingPaper.create({
      data: {
        internalAuditExecutionId: auditId,
        noteTitle: payload.noteTitle,
        noteText: payload.noteText,
        classification: payload.classification ?? null,
        authoredByUserId: context.actorUserId
      }
    });
  }

  async addSampleTest(auditId: string, payload: SampleTestDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);
    this.assertFieldworkStage(audit.status);

    return this.prisma.internalAuditSampleTest.create({
      data: {
        internalAuditExecutionId: auditId,
        sampleReference: payload.sampleReference,
        testArea: payload.testArea,
        testProcedure: payload.testProcedure,
        sampleSize: payload.sampleSize,
        exceptionsNoted: payload.exceptionsNoted ?? null,
        resultSummary: payload.resultSummary,
        testedByUserId: context.actorUserId
      }
    });
  }

  async createIssue(auditId: string, payload: IssueDraftDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);
    this.assertFieldworkStage(audit.status);

    return this.prisma.$transaction(async (tx) => {
      const updatedAudit = await tx.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          paraNumberCounter: {
            increment: 1
          }
        },
        select: { paraNumberCounter: true }
      });

      return tx.internalAuditIssue.create({
        data: {
          internalAuditExecutionId: auditId,
          paraNumber: updatedAudit.paraNumberCounter,
          title: payload.title,
          issueText: payload.issueText,
          riskRating: payload.riskRating,
          rootCause: payload.rootCause ?? null,
          recommendation: payload.recommendation ?? null,
          raisedByUserId: context.actorUserId
        }
      });
    });
  }

  async addReviewerNote(auditId: string, payload: ReviewerNoteDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (
      ![
        InternalAuditStatus.UNDER_REVIEW,
        InternalAuditStatus.CLARIFICATION_REQUIRED,
        InternalAuditStatus.FINALIZED
      ].includes(audit.status)
    ) {
      throw new AppError("Reviewer notes can be added only during review stages", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    return this.prisma.internalAuditReviewerNote.create({
      data: {
        internalAuditExecutionId: auditId,
        noteText: payload.noteText,
        linkedIssueId: payload.linkedIssueId ?? null,
        noteCategory: payload.noteCategory ?? null,
        createdByUserId: context.actorUserId
      }
    });
  }

  async submitForReview(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (![InternalAuditStatus.IN_PROGRESS, InternalAuditStatus.CLARIFICATION_REQUIRED].includes(audit.status)) {
      throw new AppError("Audit cannot be submitted for review", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    const hasReviewer = audit.assignments.some((item) => item.assignmentRole === InternalAuditAssignmentRole.REVIEWER);

    if (!hasReviewer) {
      throw new AppError("Assign at least one reviewer before submission", StatusCodes.BAD_REQUEST, "REVIEWER_REQUIRED");
    }

    if (audit.checklistResponses.length === 0) {
      throw new AppError("At least one checklist response is required before review", StatusCodes.BAD_REQUEST, "CHECKLIST_RESPONSE_REQUIRED");
    }

    return this.prisma.internalAuditExecution.update({
      where: { id: auditId },
      data: {
        status: InternalAuditStatus.UNDER_REVIEW,
        reviewSubmittedAt: new Date()
      },
      include: this.auditDetailInclude()
    });
  }

  async requestClarification(auditId: string, payload: ClarificationDto, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (audit.status !== InternalAuditStatus.UNDER_REVIEW) {
      throw new AppError("Clarification can be requested only during review", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.internalAuditReviewerNote.create({
        data: {
          internalAuditExecutionId: auditId,
          noteText: payload.noteText,
          noteCategory: "CLARIFICATION",
          createdByUserId: context.actorUserId
        }
      });

      return tx.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          status: InternalAuditStatus.CLARIFICATION_REQUIRED
        },
        include: this.auditDetailInclude()
      });
    });
  }

  async finalize(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (audit.status !== InternalAuditStatus.UNDER_REVIEW) {
      throw new AppError("Only audits under review can be finalized", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.internalAuditIssue.updateMany({
        where: {
          internalAuditExecutionId: auditId,
          status: {
            in: [
              InternalAuditIssueStatus.DRAFT,
              InternalAuditIssueStatus.UNDER_REVIEW,
              InternalAuditIssueStatus.CLARIFICATION_REQUIRED
            ]
          }
        },
        data: {
          status: InternalAuditIssueStatus.FINALIZED
        }
      });

      return tx.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          status: InternalAuditStatus.FINALIZED,
          finalizedAt: new Date()
        },
        include: this.auditDetailInclude()
      });
    });
  }

  async issueReport(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (audit.status !== InternalAuditStatus.FINALIZED) {
      throw new AppError("Only finalized audits can be issued", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    return this.prisma.$transaction(async (tx) => {
      const issueCount = await tx.internalAuditIssue.count({
        where: { internalAuditExecutionId: auditId }
      });

      await tx.internalAuditIssue.updateMany({
        where: {
          internalAuditExecutionId: auditId,
          status: InternalAuditIssueStatus.FINALIZED
        },
        data: {
          status:
            issueCount > 0
              ? InternalAuditIssueStatus.MANAGEMENT_RESPONSE_PENDING
              : InternalAuditIssueStatus.CLOSED
        }
      });

      return tx.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          status: issueCount > 0 ? InternalAuditStatus.MANAGEMENT_RESPONSE_PENDING : InternalAuditStatus.ISSUED,
          issuedAt: new Date()
        },
        include: this.auditDetailInclude()
      });
    });
  }

  async recordManagementResponse(
    auditId: string,
    issueId: string,
    payload: ManagementResponseDto,
    context: ServiceContext
  ) {
    const audit = await this.getDetail(auditId, context);
    await this.assertIssueBelongsToAudit(auditId, issueId);

    if (
      ![
        InternalAuditStatus.MANAGEMENT_RESPONSE_PENDING,
        InternalAuditStatus.CAPA_OPEN,
        InternalAuditStatus.ISSUED
      ].includes(audit.status)
    ) {
      throw new AppError("Management response cannot be recorded at this stage", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    await this.prisma.internalAuditIssue.update({
      where: { id: issueId },
      data: {
        managementResponse: payload.managementResponse,
        managementResponseAt: new Date(),
        respondedByUserId: context.actorUserId,
        status: InternalAuditIssueStatus.CAPA_OPEN
      }
    });

    await this.refreshAggregateAuditStatus(auditId);
    return this.getDetail(auditId, context);
  }

  async openCapa(auditId: string, issueId: string, context: ServiceContext) {
    await this.getDetail(auditId, context);
    await this.assertIssueBelongsToAudit(auditId, issueId);

    await this.prisma.internalAuditIssue.update({
      where: { id: issueId },
      data: {
        status: InternalAuditIssueStatus.CAPA_OPEN
      }
    });

    await this.refreshAggregateAuditStatus(auditId);
    return this.getDetail(auditId, context);
  }

  async closeIssue(auditId: string, issueId: string, payload: CloseIssueDto, context: ServiceContext) {
    await this.getDetail(auditId, context);
    await this.assertIssueBelongsToAudit(auditId, issueId);

    await this.prisma.internalAuditIssue.update({
      where: { id: issueId },
      data: {
        status: InternalAuditIssueStatus.CLOSED,
        closureRemarks: payload.closureRemarks,
        closedAt: new Date()
      }
    });

    await this.refreshAggregateAuditStatus(auditId);
    return this.getDetail(auditId, context);
  }

  async closeAudit(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    const openIssues = audit.issues.filter((issue) => issue.status !== InternalAuditIssueStatus.CLOSED);

    if (openIssues.length > 0) {
      throw new AppError("All audit issues must be closed before audit closure", StatusCodes.BAD_REQUEST, "AUDIT_ISSUES_OPEN");
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedAudit = await tx.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          status: InternalAuditStatus.CLOSED,
          closedAt: new Date()
        },
        include: this.auditDetailInclude()
      });

      await tx.annualAuditPlanItem.update({
        where: { id: audit.annualPlanItemId },
        data: {
          status: AnnualPlanItemStatus.COMPLETED
        }
      });

      return updatedAudit;
    });
  }

  async reopenAudit(auditId: string, context: ServiceContext) {
    const audit = await this.getDetail(auditId, context);

    if (
      ![
        InternalAuditStatus.CLOSED,
        InternalAuditStatus.FINALIZED,
        InternalAuditStatus.ISSUED,
        InternalAuditStatus.CAPA_OPEN
      ].includes(audit.status)
    ) {
      throw new AppError("Audit cannot be reopened from the current status", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedAudit = await tx.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          status: InternalAuditStatus.REOPENED,
          reopenedAt: new Date(),
          closedAt: null
        },
        include: this.auditDetailInclude()
      });

      await tx.annualAuditPlanItem.update({
        where: { id: audit.annualPlanItemId },
        data: {
          status: AnnualPlanItemStatus.IN_PROGRESS
        }
      });

      return updatedAudit;
    });
  }

  private async refreshAggregateAuditStatus(auditId: string) {
    const audit = await this.prisma.internalAuditExecution.findUnique({
      where: { id: auditId },
      select: { annualPlanItemId: true }
    });

    if (!audit) {
      return;
    }

    const issues = await this.prisma.internalAuditIssue.findMany({
      where: { internalAuditExecutionId: auditId },
      select: { status: true, managementResponse: true }
    });

    if (issues.length === 0) {
      await this.prisma.internalAuditExecution.update({
        where: { id: auditId },
        data: {
          status: InternalAuditStatus.ISSUED
        }
      });
      return;
    }

    const allClosed = issues.every((issue) => issue.status === InternalAuditIssueStatus.CLOSED);
    const allHaveManagementResponse = issues.every(
      (issue) => issue.managementResponse && issue.managementResponse.trim().length > 0
    );

    if (allClosed) {
      await this.prisma.$transaction([
        this.prisma.internalAuditExecution.update({
          where: { id: auditId },
          data: {
            status: InternalAuditStatus.CLOSED,
            closedAt: new Date()
          }
        }),
        this.prisma.annualAuditPlanItem.update({
          where: { id: audit.annualPlanItemId },
          data: {
            status: AnnualPlanItemStatus.COMPLETED
          }
        })
      ]);
      return;
    }

    await this.prisma.internalAuditExecution.update({
      where: { id: auditId },
      data: {
        status: allHaveManagementResponse
          ? InternalAuditStatus.CAPA_OPEN
          : InternalAuditStatus.MANAGEMENT_RESPONSE_PENDING
      }
    });
  }

  private async generateAuditNo(branchCode: string) {
    const year = new Date().getFullYear();
    const count = await this.prisma.internalAuditExecution.count();
    return `IA-${year}-${branchCode}-${String(count + 1).padStart(4, "0")}`;
  }

  private async assertChecklistAvailable(checklistMasterId: string) {
    const checklist = await this.prisma.checklistMaster.findUnique({
      where: { id: checklistMasterId }
    });

    if (!checklist || checklist.status !== ChecklistStatus.PUBLISHED) {
      throw new AppError(
        "Only published checklist versions can be assigned",
        StatusCodes.BAD_REQUEST,
        "CHECKLIST_NOT_PUBLISHED"
      );
    }
  }

  private async assertIssueBelongsToAudit(auditId: string, issueId: string) {
    const issue = await this.prisma.internalAuditIssue.findFirst({
      where: {
        id: issueId,
        internalAuditExecutionId: auditId
      },
      select: { id: true }
    });

    if (!issue) {
      throw new AppError("Audit issue not found for the specified audit", StatusCodes.NOT_FOUND, "AUDIT_ISSUE_NOT_FOUND");
    }
  }

  private assertValidAssignments(assignments: AssignInternalAuditDto["assignments"]) {
    const uniqueAssignments = new Set(assignments.map((item) => `${item.userId}:${item.assignmentRole}`));

    if (uniqueAssignments.size !== assignments.length) {
      throw new AppError("Duplicate audit assignments are not allowed", StatusCodes.BAD_REQUEST, "AUDIT_ASSIGNMENT_DUPLICATE");
    }

    const hasReviewer = assignments.some((item) => item.assignmentRole === InternalAuditAssignmentRole.REVIEWER);
    const hasAuditor = assignments.some((item) =>
      [InternalAuditAssignmentRole.LEAD_AUDITOR, InternalAuditAssignmentRole.AUDITOR].includes(item.assignmentRole)
    );

    if (assignments.length > 0 && (!hasReviewer || !hasAuditor)) {
      throw new AppError(
        "Assignment set must include at least one auditor and one reviewer",
        StatusCodes.BAD_REQUEST,
        "AUDIT_ASSIGNMENT_INCOMPLETE"
      );
    }
  }

  private assertFieldworkStage(status: InternalAuditStatus) {
    if (
      ![
        InternalAuditStatus.IN_PROGRESS,
        InternalAuditStatus.CLARIFICATION_REQUIRED,
        InternalAuditStatus.UNDER_REVIEW
      ].includes(status)
    ) {
      throw new AppError("This action is allowed only during fieldwork or review", StatusCodes.BAD_REQUEST, "AUDIT_INVALID_STATUS");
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
      branchId: requestedBranchId
        ? requestedBranchId
        : {
            in: context.actorBranchIds
          }
    };
  }

  private auditListInclude() {
    return {
      branch: true,
      auditableUnit: true,
      checklistMaster: {
        select: { id: true, checklistCode: true, version: true, title: true }
      },
      assignments: {
        include: {
          user: {
            select: { id: true, fullName: true, email: true }
          }
        }
      },
      _count: {
        select: {
          issues: true,
          checklistResponses: true,
          workingPapers: true,
          reviewerNotes: true
        }
      }
    } satisfies Prisma.InternalAuditExecutionInclude;
  }

  private auditDetailInclude() {
    return {
      branch: true,
      auditableUnit: true,
      annualPlanItem: {
        include: {
          annualAuditPlan: true
        }
      },
      checklistMaster: {
        include: {
          items: {
            orderBy: { displayOrder: "asc" }
          }
        }
      },
      assignments: {
        include: {
          user: {
            select: { id: true, fullName: true, email: true }
          }
        },
        orderBy: { assignedAt: "asc" }
      },
      workingPapers: {
        include: {
          authoredBy: {
            select: { id: true, fullName: true }
          }
        },
        orderBy: { createdAt: "desc" }
      },
      sampleTests: {
        include: {
          testedBy: {
            select: { id: true, fullName: true }
          }
        },
        orderBy: { createdAt: "desc" }
      },
      checklistResponses: {
        include: {
          checklistItem: true,
          respondedBy: {
            select: { id: true, fullName: true }
          }
        },
        orderBy: { checklistItem: { displayOrder: "asc" } }
      },
      issues: {
        include: {
          raisedBy: {
            select: { id: true, fullName: true }
          },
          respondedBy: {
            select: { id: true, fullName: true }
          }
        },
        orderBy: { paraNumber: "asc" }
      },
      reviewerNotes: {
        include: {
          createdBy: {
            select: { id: true, fullName: true }
          }
        },
        orderBy: { createdAt: "desc" }
      }
    } satisfies Prisma.InternalAuditExecutionInclude;
  }
}
