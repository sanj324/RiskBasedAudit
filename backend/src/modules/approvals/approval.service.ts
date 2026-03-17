import type { Prisma, PrismaClient } from "@prisma/client";
import {
  AnnualPlanStatus,
  ApprovalStatus,
  CapaStatus,
  ChecklistStatus,
  EDPAuditStatus,
  InternalAuditStatus,
  RecordStatus,
  RepositoryDocumentStatus,
  WorkflowApprovalStatus,
  WorkflowDecisionType
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  ApprovalQueryDto,
  CreateApprovalRequestDto,
  DecisionDto,
  EscalateDto
} from "./approval.validation";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
};

export class ApprovalService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: ApprovalQueryDto, context: ServiceContext) {
    const pagination = getPagination(query);
    const where: Prisma.WorkflowApprovalRequestWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.module ? { module: { equals: query.module, mode: "insensitive" } } : {}),
      ...(query.search
        ? {
            OR: [
              { requestCode: { contains: query.search, mode: "insensitive" } },
              { targetEntityType: { contains: query.search, mode: "insensitive" } },
              { actionLabel: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(query.pendingForMe ? { currentApproverUserId: context.actorUserId } : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.workflowApprovalRequest.findMany({
        where,
        include: this.requestInclude(),
        orderBy: [{ submittedAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.workflowApprovalRequest.count({ where })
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

  async getDetail(requestId: string) {
    const request = await this.prisma.workflowApprovalRequest.findUnique({
      where: { id: requestId },
      include: this.requestDetailInclude()
    });

    if (!request) {
      throw new AppError("Approval request not found", StatusCodes.NOT_FOUND, "APPROVAL_REQUEST_NOT_FOUND");
    }

    return this.withDerived(request);
  }

  async createRequest(payload: CreateApprovalRequestDto, context: ServiceContext) {
    const requestCode = await this.generateRequestCode();

    return this.prisma.workflowApprovalRequest.create({
      data: {
        requestCode,
        module: payload.module,
        requestType: payload.requestType,
        targetEntityType: payload.targetEntityType,
        targetEntityId: payload.targetEntityId ?? null,
        actionLabel: payload.actionLabel,
        makerUserId: context.actorUserId,
        currentApproverUserId: payload.currentApproverUserId ?? null,
        slaDueAt: payload.slaDueAt ? new Date(payload.slaDueAt) : null,
        beforeSnapshot: payload.beforeSnapshot ?? undefined,
        afterSnapshot: payload.afterSnapshot ?? undefined,
        decisionMetadata: payload.decisionMetadata ?? undefined,
        history: {
          create: {
            decisionType: WorkflowDecisionType.SUBMITTED,
            remarks: "Submitted for approval",
            actorUserId: context.actorUserId
          }
        }
      },
      include: this.requestDetailInclude()
    });
  }

  async approve(requestId: string, payload: DecisionDto, context: ServiceContext) {
    const request = await this.getDetail(requestId);
    this.assertCanDecide(request, context);

    await this.applyDecision(request, "approve", payload.remarks, context.actorUserId);

    return this.prisma.workflowApprovalRequest.update({
      where: { id: requestId },
      data: {
        status: WorkflowApprovalStatus.APPROVED,
        decidedAt: new Date(),
        rejectionRemarks: null,
        history: {
          create: {
            decisionType: WorkflowDecisionType.APPROVED,
            remarks: payload.remarks,
            actorUserId: context.actorUserId
          }
        }
      },
      include: this.requestDetailInclude()
    }).then((item) => this.withDerived(item));
  }

  async reject(requestId: string, payload: DecisionDto, context: ServiceContext) {
    const request = await this.getDetail(requestId);
    this.assertCanDecide(request, context);

    await this.applyDecision(request, "reject", payload.remarks, context.actorUserId);

    return this.prisma.workflowApprovalRequest.update({
      where: { id: requestId },
      data: {
        status: WorkflowApprovalStatus.REJECTED,
        decidedAt: new Date(),
        rejectionRemarks: payload.remarks,
        history: {
          create: {
            decisionType: WorkflowDecisionType.REJECTED,
            remarks: payload.remarks,
            actorUserId: context.actorUserId
          }
        }
      },
      include: this.requestDetailInclude()
    }).then((item) => this.withDerived(item));
  }

  async escalate(requestId: string, payload: EscalateDto, context: ServiceContext) {
    const request = await this.getDetail(requestId);
    this.assertCanViewOrDecide(request, context);

    return this.prisma.workflowApprovalRequest.update({
      where: { id: requestId },
      data: {
        status: WorkflowApprovalStatus.ESCALATED,
        escalationLevel: { increment: 1 },
        lastEscalatedAt: new Date(),
        currentApproverUserId: payload.newApproverUserId ?? request.currentApproverUserId,
        slaDueAt: payload.slaDueAt ? new Date(payload.slaDueAt) : request.slaDueAt,
        history: {
          create: {
            decisionType: WorkflowDecisionType.ESCALATED,
            remarks: payload.remarks,
            actorUserId: context.actorUserId
          }
        }
      },
      include: this.requestDetailInclude()
    }).then((item) => this.withDerived(item));
  }

  private async applyDecision(
    request: Awaited<ReturnType<ApprovalService["getDetail"]>>,
    decision: "approve" | "reject",
    remarks: string,
    actorUserId: string
  ) {
    const targetEntityId = request.targetEntityId;
    const after = request.afterSnapshot as Record<string, unknown> | null | undefined;

    switch (request.targetEntityType) {
      case "BRANCH_CHANGE_REQUEST":
        if (!targetEntityId) return;
        await this.prisma.branchChangeRequest.update({
          where: { id: targetEntityId },
          data: {
            status: decision === "approve" ? ApprovalStatus.APPROVED : ApprovalStatus.REJECTED,
            checkerUserId: actorUserId,
            reviewedAt: new Date(),
            reviewRemarks: remarks
          }
        });
        return;
      case "CHECKLIST_PUBLICATION_REQUEST":
        if (!targetEntityId) return;
        await this.prisma.checklistPublicationRequest.update({
          where: { id: targetEntityId },
          data: {
            status: decision === "approve" ? ApprovalStatus.APPROVED : ApprovalStatus.REJECTED,
            checkerUserId: actorUserId,
            reviewedAt: new Date(),
            reviewRemarks: remarks
          }
        });
        if (after?.checklistMasterId && typeof after.checklistMasterId === "string") {
          await this.prisma.checklistMaster.update({
            where: { id: after.checklistMasterId },
            data: {
              status: decision === "approve" ? ChecklistStatus.PUBLISHED : ChecklistStatus.DRAFT
            }
          });
        }
        return;
      case "REGULATORY_DOCUMENT_PUBLICATION_REQUEST":
        if (!targetEntityId) return;
        await this.prisma.regulatoryDocumentPublicationRequest.update({
          where: { id: targetEntityId },
          data: {
            status: decision === "approve" ? ApprovalStatus.APPROVED : ApprovalStatus.REJECTED,
            checkerUserId: actorUserId,
            reviewedAt: new Date(),
            reviewRemarks: remarks
          }
        });
        if (after?.regulatoryDocumentId && typeof after.regulatoryDocumentId === "string") {
          await this.prisma.regulatoryDocument.update({
            where: { id: after.regulatoryDocumentId },
            data: {
              status: decision === "approve" ? RepositoryDocumentStatus.PUBLISHED : RepositoryDocumentStatus.DRAFT,
              approvedByUserId: decision === "approve" ? actorUserId : null,
              publishedAt: decision === "approve" ? new Date() : null
            }
          });
        }
        return;
      case "ANNUAL_AUDIT_PLAN":
        if (!targetEntityId) return;
        await this.prisma.annualAuditPlan.update({
          where: { id: targetEntityId },
          data: {
            status: decision === "approve" ? AnnualPlanStatus.APPROVED : AnnualPlanStatus.REJECTED,
            approvedByUserId: actorUserId,
            approvedAt: decision === "approve" ? new Date() : undefined,
            rejectionRemarks: remarks
          }
        });
        return;
      case "CAPA_CLOSURE":
        if (!targetEntityId) return;
        await this.prisma.capa.update({
          where: { id: targetEntityId },
          data: {
            status: decision === "approve" ? CapaStatus.CLOSED : CapaStatus.REOPENED,
            closedAt: decision === "approve" ? new Date() : null,
            reopenedAt: decision === "reject" ? new Date() : null
          }
        });
        return;
      case "INTERNAL_AUDIT_REPORT":
        if (!targetEntityId) return;
        await this.prisma.internalAuditExecution.update({
          where: { id: targetEntityId },
          data: {
            status: decision === "approve" ? InternalAuditStatus.ISSUED : InternalAuditStatus.FINALIZED,
            issuedAt: decision === "approve" ? new Date() : null
          }
        });
        return;
      case "EDP_AUDIT_REPORT":
        if (!targetEntityId) return;
        await this.prisma.edpAuditExecution.update({
          where: { id: targetEntityId },
          data: {
            status: decision === "approve" ? EDPAuditStatus.ISSUED : EDPAuditStatus.FINALIZED,
            issuedAt: decision === "approve" ? new Date() : null
          }
        });
        return;
      case "USER_CREATION":
        if (decision !== "approve" || !after) return;
        await this.applyUserCreation(after);
        return;
      case "ROLE_CHANGE":
        if (decision !== "approve" || !after) return;
        await this.applyRoleChange(after);
        return;
      case "SENSITIVE_SETTINGS":
        return;
      default:
        return;
    }
  }

  private async applyUserCreation(after: Record<string, unknown>) {
    const username = this.asString(after.username);
    const email = this.asString(after.email);
    const fullName = this.asString(after.fullName);
    const passwordHash = this.asString(after.passwordHash);
    const roleIds = Array.isArray(after.roleIds) ? after.roleIds.map((item) => this.asString(item)).filter(Boolean) : [];
    const branchIds = Array.isArray(after.branchIds) ? after.branchIds.map((item) => this.asString(item)).filter(Boolean) : [];

    if (!username || !email || !fullName || !passwordHash) {
      throw new AppError("Incomplete user snapshot for approval application", StatusCodes.BAD_REQUEST, "APPROVAL_SNAPSHOT_INVALID");
    }

    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        fullName,
        passwordHash,
        employeeCode: this.asString(after.employeeCode) || null,
        mobile: this.asString(after.mobile) || null,
        status: RecordStatus.ACTIVE,
        isActive: true
      }
    });

    if (roleIds.length) {
      await this.prisma.userRole.createMany({
        data: roleIds.map((roleId) => ({
          userId: user.id,
          roleId
        })),
        skipDuplicates: true
      });
    }

    if (branchIds.length) {
      await this.prisma.userBranchAccess.createMany({
        data: branchIds.map((branchId) => ({
          userId: user.id,
          branchId,
          accessType: "MAINTAINED",
          effectiveFrom: new Date()
        })),
        skipDuplicates: true
      });
    }
  }

  private async applyRoleChange(after: Record<string, unknown>) {
    const userId = this.asString(after.userId);
    const roleIds = Array.isArray(after.roleIds) ? after.roleIds.map((item) => this.asString(item)).filter(Boolean) : [];

    if (!userId) {
      throw new AppError("Role change snapshot is missing userId", StatusCodes.BAD_REQUEST, "APPROVAL_SNAPSHOT_INVALID");
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userRole.deleteMany({ where: { userId } });
      if (roleIds.length) {
        await tx.userRole.createMany({
          data: roleIds.map((roleId) => ({ userId, roleId })),
          skipDuplicates: true
        });
      }
    });
  }

  private assertCanDecide(
    request: Awaited<ReturnType<ApprovalService["getDetail"]>>,
    context: ServiceContext
  ) {
    if (request.makerUserId === context.actorUserId) {
      throw new AppError("Maker cannot approve or reject own request", StatusCodes.FORBIDDEN, "MAKER_CHECKER_VIOLATION");
    }

    if (request.status !== WorkflowApprovalStatus.PENDING && request.status !== WorkflowApprovalStatus.ESCALATED) {
      throw new AppError("Approval request is not pending", StatusCodes.BAD_REQUEST, "APPROVAL_REQUEST_INVALID_STATE");
    }

    if (request.currentApproverUserId && request.currentApproverUserId !== context.actorUserId) {
      throw new AppError("Approval request is assigned to another approver", StatusCodes.FORBIDDEN, "APPROVAL_ASSIGNEE_MISMATCH");
    }
  }

  private assertCanViewOrDecide(
    request: Awaited<ReturnType<ApprovalService["getDetail"]>>,
    context: ServiceContext
  ) {
    if (
      request.currentApproverUserId &&
      request.currentApproverUserId !== context.actorUserId &&
      request.makerUserId !== context.actorUserId &&
      !context.actorPermissionKeys.includes("approval.approve")
    ) {
      throw new AppError("Approval request access denied", StatusCodes.FORBIDDEN, "FORBIDDEN");
    }
  }

  private withDerived<T extends { submittedAt: Date; slaDueAt: Date | null; status: WorkflowApprovalStatus }>(item: T) {
    const now = new Date();
    const ageingHours = Math.max(0, Math.floor((now.getTime() - item.submittedAt.getTime()) / (1000 * 60 * 60)));
    const slaBreached = Boolean(item.slaDueAt && item.slaDueAt < now && [WorkflowApprovalStatus.PENDING, WorkflowApprovalStatus.ESCALATED].includes(item.status));

    return {
      ...item,
      ageingHours,
      slaBreached
    };
  }

  private async generateRequestCode() {
    const year = new Date().getFullYear();
    const count = await this.prisma.workflowApprovalRequest.count();
    return `APR-${year}-${String(count + 1).padStart(6, "0")}`;
  }

  private asString(value: unknown) {
    return typeof value === "string" ? value : "";
  }

  private requestInclude() {
    return {
      maker: { select: { id: true, fullName: true, email: true } },
      currentApprover: { select: { id: true, fullName: true, email: true } },
      history: {
        orderBy: { actedAt: "desc" },
        take: 1,
        include: { actor: { select: { id: true, fullName: true } } }
      }
    } satisfies Prisma.WorkflowApprovalRequestInclude;
  }

  private requestDetailInclude() {
    return {
      maker: { select: { id: true, fullName: true, email: true } },
      currentApprover: { select: { id: true, fullName: true, email: true } },
      history: {
        orderBy: { actedAt: "asc" },
        include: { actor: { select: { id: true, fullName: true, email: true } } }
      }
    } satisfies Prisma.WorkflowApprovalRequestInclude;
  }
}
