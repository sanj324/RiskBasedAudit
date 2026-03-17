import type { PrismaClient, ReportCode, ReportFileFormat, ReportRunStatus } from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import { buildReportExcel } from "./report.excel";
import { buildReportPdf } from "./report.pdf";
import type { GenerateReportDto, ReportHistoryQueryDto } from "./report.validation";

type ServiceContext = {
  actorUserId: string;
  actorName: string;
  actorBranchIds: string[];
};

export class ReportService {
  constructor(private readonly prisma: PrismaClient) {}

  listCatalog() {
    return [
      ["AUDIT_REPORT", "Audit Report"],
      ["BRANCH_AUDIT_SUMMARY", "Branch Audit Summary"],
      ["PENDING_OBSERVATIONS", "Pending Observations Report"],
      ["CAPA_AGEING", "CAPA Ageing Report"],
      ["CONCURRENT_IRREGULARITY", "Concurrent Irregularity Report"],
      ["EDP_CONTROL_GAP", "EDP Control Gap Report"],
      ["CYBER_VULNERABILITY_STATUS", "Cyber Vulnerability Status Report"],
      ["COMPLIANCE_EXCEPTION", "Compliance Exception Report"],
      ["REPEAT_IRREGULARITY", "Repeat Irregularity Report"],
      ["BOARD_AUDIT_COMMITTEE_SUMMARY", "Board / Audit Committee Summary"],
      ["BRANCH_RISK_SCORECARD", "Branch Risk Scorecard"],
      ["OVERDUE_RECTIFICATION", "Overdue Rectification Report"]
    ].map(([code, label]) => ({ code, label }));
  }

  async listHistory(query: ReportHistoryQueryDto) {
    const pagination = getPagination(query);
    const where = {
      ...(query.reportCode ? { reportCode: query.reportCode } : {}),
      ...(query.format ? { format: query.format } : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.reportRunLog.findMany({
        where,
        include: {
          requestedBy: { select: { fullName: true, email: true } },
          signedBy: { select: { fullName: true } }
        },
        orderBy: { generatedAt: "desc" },
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.reportRunLog.count({ where })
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

  async generate(payload: GenerateReportDto, context: ServiceContext) {
    try {
      if (payload.signedByUserId && !payload.isFinal) {
        throw new AppError("Signed metadata can be attached only for final reports", StatusCodes.BAD_REQUEST, "REPORT_SIGNING_INVALID");
      }

      const rows = await this.getRows(payload.reportCode, payload.filters, context);
      const fileBase = `${payload.reportCode.toLowerCase()}-${Date.now()}`;
      const fileName = payload.format === "PDF" ? `${fileBase}.pdf` : `${fileBase}.xlsx`;

      const buffer =
        payload.format === "PDF"
          ? await buildReportPdf({
              title: this.humanize(payload.reportCode),
              generatedBy: context.actorName,
              watermarkText: payload.watermarkText,
              rows
            })
          : Buffer.from(
              await buildReportExcel({
                title: this.humanize(payload.reportCode),
                rows,
                watermarkText: payload.watermarkText
              })
            );

      const log = await this.prisma.reportRunLog.create({
        data: {
          reportCode: payload.reportCode as ReportCode,
          format: payload.format as ReportFileFormat,
          status: "GENERATED" as ReportRunStatus,
          requestedByUserId: context.actorUserId,
          fileName,
          watermarkText: payload.watermarkText ?? null,
          isFinal: payload.isFinal,
          signedByUserId: payload.signedByUserId ?? null,
          signedAt: payload.isFinal && payload.signedByUserId ? new Date() : null,
          parameterJson: payload.filters,
          rowCount: rows.length
        }
      });

      return {
        buffer,
        fileName,
        mimeType:
          payload.format === "PDF"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        log
      };
    } catch (error) {
      await this.prisma.reportRunLog.create({
        data: {
          reportCode: payload.reportCode as ReportCode,
          format: payload.format as ReportFileFormat,
          status: "FAILED" as ReportRunStatus,
          requestedByUserId: context.actorUserId,
          fileName: `${payload.reportCode.toLowerCase()}-failed`,
          watermarkText: payload.watermarkText ?? null,
          isFinal: payload.isFinal,
          signedByUserId: payload.signedByUserId ?? null,
          parameterJson: payload.filters,
          rowCount: 0,
          errorMessage: error instanceof Error ? error.message : "Report generation failed"
        }
      });
      throw error;
    }
  }

  private async getRows(reportCode: GenerateReportDto["reportCode"], filters: GenerateReportDto["filters"], context: ServiceContext) {
    const branchScope = context.actorBranchIds.length > 0 ? { in: context.actorBranchIds } : undefined;
    const branchFilter = filters.branchId ? filters.branchId : undefined;
    const scopedBranchIds = branchFilter ? [branchFilter] : context.actorBranchIds;

    switch (reportCode) {
      case "AUDIT_REPORT":
      case "BRANCH_AUDIT_SUMMARY":
      case "BOARD_AUDIT_COMMITTEE_SUMMARY":
        return this.prisma.internalAuditExecution.findMany({
          where: {
            branchId: branchFilter ? branchFilter : branchScope ? { in: scopedBranchIds } : undefined
          },
          select: {
            auditNo: true,
            title: true,
            status: true,
            branch: { select: { branchName: true, regionName: true } },
            createdAt: true
          }
        }).then((items) =>
          items.map((item) => ({
            auditNo: item.auditNo,
            title: item.title,
            status: item.status,
            branch: item.branch.branchName,
            region: item.branch.regionName,
            createdAt: item.createdAt.toISOString()
          }))
        );

      case "PENDING_OBSERVATIONS":
      case "REPEAT_IRREGULARITY":
      case "OVERDUE_RECTIFICATION":
      case "COMPLIANCE_EXCEPTION":
        return this.prisma.observation.findMany({
          where: {
            ...(branchFilter ? { linkedBranchId: branchFilter } : {}),
            ...(branchScope && !branchFilter ? { linkedBranchId: { in: scopedBranchIds } } : {}),
            ...(reportCode === "PENDING_OBSERVATIONS" ? { status: { notIn: ["CLOSED", "VERIFIED"] } } : {}),
            ...(reportCode === "REPEAT_IRREGULARITY" ? { repeatFindingFlag: true } : {}),
            ...(reportCode === "OVERDUE_RECTIFICATION" ? { dueDate: { lt: new Date() }, status: { notIn: ["CLOSED", "VERIFIED"] } } : {}),
            ...(reportCode === "COMPLIANCE_EXCEPTION"
              ? {
                  OR: [{ linkedRegulatoryReferences: { isEmpty: false } }, { repositoryClauseMappings: { some: {} } }]
                }
              : {})
          },
          select: {
            observationNo: true,
            title: true,
            severity: true,
            status: true,
            dueDate: true,
            linkedBranch: { select: { branchName: true } }
          }
        }).then((items) =>
          items.map((item) => ({
            observationNo: item.observationNo,
            title: item.title,
            severity: item.severity,
            status: item.status,
            dueDate: item.dueDate.toISOString(),
            branch: item.linkedBranch.branchName
          }))
        );

      case "CAPA_AGEING":
        return this.prisma.capa.findMany({
          where: {
            ...(branchFilter ? { linkedBranchId: branchFilter } : {}),
            ...(branchScope && !branchFilter ? { linkedBranchId: { in: scopedBranchIds } } : {})
          },
          select: {
            capaNo: true,
            status: true,
            targetDate: true,
            completionPercent: true,
            linkedBranch: { select: { branchName: true } },
            actionOwner: { select: { fullName: true } }
          }
        }).then((items) =>
          items.map((item) => ({
            capaNo: item.capaNo,
            status: item.status,
            targetDate: item.targetDate.toISOString(),
            completionPercent: item.completionPercent,
            branch: item.linkedBranch.branchName,
            owner: item.actionOwner.fullName
          }))
        );

      case "CONCURRENT_IRREGULARITY":
      case "BRANCH_RISK_SCORECARD":
        return this.prisma.branchRiskAssessment.findMany({
          where: {
            ...(branchFilter ? { branchId: branchFilter } : {}),
            ...(branchScope && !branchFilter ? { branchId: { in: scopedBranchIds } } : {})
          },
          select: {
            assessmentYear: true,
            weightedRiskScore: true,
            concurrentIrregularityScore: true,
            cyberIncidentScore: true,
            branch: { select: { branchName: true, regionName: true, riskCategory: true } }
          },
          orderBy: { assessmentDate: "desc" }
        }).then((items) =>
          items.map((item) => ({
            branch: item.branch.branchName,
            region: item.branch.regionName,
            riskCategory: item.branch.riskCategory,
            assessmentYear: item.assessmentYear,
            weightedRiskScore: item.weightedRiskScore,
            concurrentIrregularityScore: item.concurrentIrregularityScore,
            cyberIncidentScore: item.cyberIncidentScore
          }))
        );

      case "EDP_CONTROL_GAP":
        return this.prisma.edpAuditFinding.findMany({
          where: {
            edpAuditExecution: {
              ...(branchFilter ? { branchId: branchFilter } : {}),
              ...(branchScope && !branchFilter ? { branchId: { in: scopedBranchIds } } : {})
            }
          },
          select: {
            title: true,
            domainArea: true,
            severity: true,
            status: true,
            edpAuditExecution: { select: { auditNo: true, branch: { select: { branchName: true } } } }
          }
        }).then((items) =>
          items.map((item) => ({
            auditNo: item.edpAuditExecution.auditNo,
            branch: item.edpAuditExecution.branch.branchName,
            title: item.title,
            domainArea: item.domainArea,
            severity: item.severity,
            status: item.status
          }))
        );

      case "CYBER_VULNERABILITY_STATUS":
        return this.prisma.cyberVulnerability.findMany({
          where: {
            ...(branchFilter ? { branchId: branchFilter } : {}),
            ...(branchScope && !branchFilter ? { branchId: { in: scopedBranchIds } } : {})
          },
          select: {
            vulnerabilityTitle: true,
            severity: true,
            status: true,
            targetClosureDate: true,
            branch: { select: { branchName: true } },
            remediationOwner: { select: { fullName: true } }
          }
        }).then((items) =>
          items.map((item) => ({
            title: item.vulnerabilityTitle,
            severity: item.severity,
            status: item.status,
            targetClosureDate: item.targetClosureDate.toISOString(),
            branch: item.branch.branchName,
            remediationOwner: item.remediationOwner.fullName
          }))
        );

      default:
        throw new AppError("Unsupported report code", StatusCodes.BAD_REQUEST, "REPORT_CODE_UNSUPPORTED");
    }
  }

  private humanize(value: string) {
    return value
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/\b\w/g, (character) => character.toUpperCase());
  }
}
