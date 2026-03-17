import type { Prisma, PrismaClient } from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import { safeParseJson } from "./audit-log.utils";

type AccessContext = {
  actorPermissionKeys: string[];
  actorBranchIds: string[];
};

type AuditLogQuery = {
  page?: number;
  pageSize?: number;
  userId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  success?: "true" | "false";
  branchId?: string;
  fromDate?: string;
  toDate?: string;
};

export class AuditLogService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: AuditLogQuery, context: AccessContext) {
    const pagination = getPagination(query);
    const where: Prisma.AuditLogWhereInput = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.action ? { action: { contains: query.action, mode: "insensitive" } } : {}),
      ...(query.entityType ? { entityType: { contains: query.entityType, mode: "insensitive" } } : {}),
      ...(query.entityId ? { entityId: query.entityId } : {}),
      ...(query.success ? { success: query.success === "true" } : {}),
      ...(query.branchId ? { branchContext: { has: query.branchId } } : {}),
      ...(context.actorBranchIds.length > 0 ? { OR: [{ branchContext: { isEmpty: true } }, { branchContext: { hasSome: context.actorBranchIds } }] } : {}),
      ...this.buildDateWhere(query)
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { fullName: true, email: true } }
        },
        orderBy: { timestamp: "desc" },
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.auditLog.count({ where })
    ]);

    return {
      items: items.map((item) => this.redact(item, context)),
      pagination: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        total,
        totalPages: Math.ceil(total / pagination.pageSize)
      }
    };
  }

  async detail(auditLogId: string, context: AccessContext) {
    const item = await this.prisma.auditLog.findUnique({
      where: { id: auditLogId },
      include: {
        user: { select: { fullName: true, email: true } }
      }
    });

    if (!item) {
      throw new AppError("Audit log entry not found", StatusCodes.NOT_FOUND, "AUDIT_LOG_NOT_FOUND");
    }

    if (context.actorBranchIds.length > 0 && item.branchContext.length > 0 && !item.branchContext.some((branchId) => context.actorBranchIds.includes(branchId))) {
      throw new AppError("Access to this audit log entry is not allowed", StatusCodes.FORBIDDEN, "AUDIT_LOG_BRANCH_DENIED");
    }

    return this.redact(item, context);
  }

  async listSystemLogs(query: AuditLogQuery) {
    const pagination = getPagination(query);
    const where: Prisma.SystemLogEntryWhereInput = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.action ? { eventType: { contains: query.action, mode: "insensitive" } } : {}),
      ...this.buildDateWhere(query, "timestamp")
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.systemLogEntry.findMany({
        where,
        include: {
          user: { select: { fullName: true, email: true } }
        },
        orderBy: { timestamp: "desc" },
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.systemLogEntry.count({ where })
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

  private buildDateWhere(query: AuditLogQuery, field: "timestamp" = "timestamp") {
    const fromDate = query.fromDate ? new Date(query.fromDate) : undefined;
    const toDate = query.toDate ? new Date(query.toDate) : undefined;
    if (toDate) {
      toDate.setHours(23, 59, 59, 999);
    }

    if (!fromDate && !toDate) {
      return {};
    }

    return {
      [field]: {
        ...(fromDate ? { gte: fromDate } : {}),
        ...(toDate ? { lte: toDate } : {})
      }
    };
  }

  private redact<T extends { oldValue: unknown; newValue: unknown; metadata: unknown }>(item: T, context: AccessContext) {
    const canViewRaw = context.actorPermissionKeys.includes("audittrail.export");

    return {
      ...item,
      oldValue: canViewRaw ? item.oldValue : safeParseJson(item.oldValue),
      newValue: canViewRaw ? item.newValue : safeParseJson(item.newValue),
      metadata: safeParseJson(item.metadata)
    };
  }
}
