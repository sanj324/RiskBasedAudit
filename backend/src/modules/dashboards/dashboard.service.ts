import type {
  CapaStatus,
  EDPAuditStatus,
  InternalAuditStatus,
  ObservationSeverity,
  ObservationStatus,
  PrismaClient,
  RepositoryDocumentStatus,
  VulnerabilitySeverity,
  VulnerabilityStatus
} from "@prisma/client";
import {
  CapaStatus as CapaStatusEnum,
  EDPAuditAssignmentRole,
  EDPAuditStatus as EDPAuditStatusEnum,
  InternalAuditAssignmentRole,
  InternalAuditStatus as InternalAuditStatusEnum,
  VulnerabilityStatus as VulnerabilityStatusEnum,
  WorkflowApprovalStatus
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import type { DashboardFilterDto } from "./dashboard.validation";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
  actorBranchIds: string[];
};

type ScopedBranch = {
  id: string;
  branchName: string;
  regionName: string | null;
  riskCategory: string;
};

type DistributionPoint = { label: string; value: number };
type TrendPoint = { label: string; value: number };
type ReviewerRow = { reviewerId: string; reviewerName: string; completed: boolean; pending: boolean };

export class DashboardService {
  constructor(private readonly prisma: PrismaClient) {}

  private getEDPAuditExecutionDelegate() {
    const delegate = (this.prisma as unknown as Record<string, unknown>).eDPAuditExecution;
    if (!delegate) {
      throw new AppError("EDP audit execution delegate is not available", StatusCodes.INTERNAL_SERVER_ERROR, "PRISMA_DELEGATE_MISSING");
    }

    return delegate as {
      findMany: (args: unknown) => Promise<
        Array<{
          branchId: string;
          status: EDPAuditStatus;
          scorePercent: number;
          createdAt: Date;
          assignments: Array<{
            userId: string;
            user: { fullName: string };
          }>;
        }>
      >;
    };
  }

  private getEDPAuditFindingDelegate() {
    const delegate = (this.prisma as unknown as Record<string, unknown>).eDPAuditFinding;
    if (!delegate) {
      throw new AppError("EDP audit finding delegate is not available", StatusCodes.INTERNAL_SERVER_ERROR, "PRISMA_DELEGATE_MISSING");
    }

    return delegate as {
      findMany: (args: unknown) => Promise<
        Array<{
          severity: string;
          status: string;
          createdAt: Date;
          edpAuditExecution: { branchId: string };
        }>
      >;
    };
  }

  async getExecutiveDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const branches = await this.getScopedBranches(filters, context);
    const branchIds = branches.map((branch) => branch.id);
    const range = this.dateRange(filters);
    const riskMap = await this.latestRisk(branchIds);

    const [planCount, internalAudits, edpAudits, observations, capas, vulnerabilities] = await Promise.all([
      this.prisma.annualAuditPlanItem.count({
        where: {
          annualAuditPlan: { status: "APPROVED" },
          ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
          ...range.createdAt
        }
      }),
      this.prisma.internalAuditExecution.findMany({
        where: {
          ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
          ...(filters.status ? { status: filters.status as InternalAuditStatus } : {}),
          ...range.createdAt
        },
        select: {
          branchId: true,
          status: true,
          createdAt: true,
          assignments: {
            where: {
              assignmentRole: InternalAuditAssignmentRole.REVIEWER,
              ...(filters.reviewerUserId ? { userId: filters.reviewerUserId } : {})
            },
            select: { userId: true, user: { select: { fullName: true } } }
          }
        }
      }),
      this.getEDPAuditExecutionDelegate().findMany({
        where: {
          ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
          ...(filters.status ? { status: filters.status as EDPAuditStatus } : {}),
          ...range.createdAt
        },
        select: {
          branchId: true,
          status: true,
          createdAt: true,
          assignments: {
            where: {
              assignmentRole: EDPAuditAssignmentRole.REVIEWER,
              ...(filters.reviewerUserId ? { userId: filters.reviewerUserId } : {})
            },
            select: { userId: true, user: { select: { fullName: true } } }
          }
        }
      }),
      this.prisma.observation.findMany({
        where: {
          ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}),
          ...(filters.severity ? { severity: filters.severity as ObservationSeverity } : {}),
          ...(filters.status ? { status: filters.status as ObservationStatus } : {}),
          ...(filters.ownerUserId ? { ownerUserId: filters.ownerUserId } : {}),
          ...range.createdAt
        },
        select: {
          linkedBranchId: true,
          severity: true,
          status: true,
          dueDate: true,
          repeatFindingFlag: true,
          createdAt: true
        }
      }),
      this.prisma.capa.findMany({
        where: {
          ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}),
          ...(filters.status ? { status: filters.status as CapaStatus } : {}),
          ...(filters.ownerUserId ? { actionOwnerUserId: filters.ownerUserId } : {}),
          ...range.createdAt
        },
        select: {
          linkedBranchId: true,
          status: true,
          targetDate: true,
          createdAt: true
        }
      }),
      this.prisma.cyberVulnerability.findMany({
        where: {
          ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
          ...(filters.severity ? { severity: filters.severity as VulnerabilitySeverity } : {}),
          ...(filters.status ? { status: filters.status as VulnerabilityStatus } : {}),
          ...(filters.ownerUserId ? { remediationOwnerUserId: filters.ownerUserId } : {}),
          ...range.createdAt
        },
        select: {
          branchId: true,
          severity: true,
          status: true,
          targetClosureDate: true,
          createdAt: true
        }
      })
    ]);

    const totalAudits = internalAudits.length + edpAudits.length;
    const openObservations = observations.filter((item) => !["CLOSED", "VERIFIED"].includes(item.status)).length;
    const overdueObservations = observations.filter((item) => !["CLOSED", "VERIFIED"].includes(item.status) && this.isOverdue(item.dueDate)).length;
    const openCapas = capas.filter((item) => item.status !== CapaStatusEnum.CLOSED).length;
    const overdueCapas = capas.filter((item) => item.status !== CapaStatusEnum.CLOSED && this.isOverdue(item.targetDate)).length;

    return {
      kpis: [
        { key: "coverage", label: "Audit Coverage %", value: this.percent(totalAudits, Math.max(planCount, 1)), format: "percent" },
        { key: "overdue", label: "Overdue Action %", value: this.percent(overdueObservations + overdueCapas, Math.max(openObservations + openCapas, 1)), format: "percent" },
        { key: "repeat", label: "Repeat Finding %", value: this.percent(observations.filter((item) => item.repeatFindingFlag).length, Math.max(observations.length, 1)), format: "percent" },
        { key: "highRisk", label: "High-Risk Branches", value: Array.from(riskMap.values()).filter((item) => item.weightedRiskScore >= 70).length },
        { key: "criticalVulns", label: "Open Critical Vulnerabilities", value: vulnerabilities.filter((item) => item.severity === "CRITICAL" && item.status !== VulnerabilityStatusEnum.CLOSED).length }
      ],
      trends: {
        primary: this.monthlyTrend([...internalAudits, ...edpAudits].map((item) => item.createdAt)),
        secondary: this.monthlyTrend([...observations, ...capas].map((item) => item.createdAt))
      },
      severityDistribution: this.mergeDistributions(this.countBy(observations, (item) => item.severity), this.countBy(vulnerabilities, (item) => item.severity)),
      ageing: this.ageingBuckets([
        ...observations.filter((item) => !["CLOSED", "VERIFIED"].includes(item.status)).map((item) => item.dueDate),
        ...capas.filter((item) => item.status !== CapaStatusEnum.CLOSED).map((item) => item.targetDate)
      ]),
      branchDrilldown: this.branchDrilldown(branches, observations, capas, vulnerabilities, internalAudits, edpAudits),
      heatmap: this.heatmap(branches, riskMap, observations, capas, vulnerabilities),
      reviewerProductivity: this.reviewerProductivity([
        ...internalAudits.flatMap((audit) =>
          audit.assignments.map((assignment) => ({
            reviewerId: assignment.userId,
            reviewerName: assignment.user.fullName,
            completed: ["FINALIZED", "ISSUED", "CLOSED"].includes(audit.status),
            pending: ["UNDER_REVIEW", "CLARIFICATION_REQUIRED"].includes(audit.status)
          }))
        ),
        ...edpAudits.flatMap((audit) =>
          audit.assignments.map((assignment) => ({
            reviewerId: assignment.userId,
            reviewerName: assignment.user.fullName,
            completed: ["FINALIZED", "ISSUED", "CLOSED"].includes(audit.status),
            pending: audit.status === "UNDER_REVIEW"
          }))
        )
      ]),
      highlights: {
        totalAudits,
        openObservations,
        overdueCapas
      }
    };
  }

  async getInternalAuditDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const branches = await this.getScopedBranches(filters, context);
    const branchIds = branches.map((branch) => branch.id);
    const range = this.dateRange(filters);
    const riskMap = await this.latestRisk(branchIds);

    const [audits, issues, observations] = await Promise.all([
      this.prisma.internalAuditExecution.findMany({
        where: {
          ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
          ...(filters.status ? { status: filters.status as InternalAuditStatus } : {}),
          ...range.createdAt
        },
        select: {
          branchId: true,
          status: true,
          createdAt: true,
          checklistResponses: { select: { status: true } },
          assignments: {
            where: {
              assignmentRole: InternalAuditAssignmentRole.REVIEWER,
              ...(filters.reviewerUserId ? { userId: filters.reviewerUserId } : {})
            },
            select: { userId: true, user: { select: { fullName: true } } }
          }
        }
      }),
      this.prisma.internalAuditIssue.findMany({
        where: {
          internalAuditExecution: { ...(branchIds.length ? { branchId: { in: branchIds } } : {}) },
          ...range.createdAt
        },
        select: { status: true }
      }),
      this.prisma.observation.findMany({
        where: {
          internalAuditExecutionId: { not: null },
          ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}),
          ...(filters.severity ? { severity: filters.severity as ObservationSeverity } : {}),
          ...range.createdAt
        },
        select: {
          linkedBranchId: true,
          severity: true,
          status: true,
          dueDate: true,
          createdAt: true
        }
      })
    ]);

    const completedResponses = audits.reduce((total, audit) => total + audit.checklistResponses.filter((item) => ["COMPLETED", "REVIEWED"].includes(item.status)).length, 0);
    const totalResponses = audits.reduce((total, audit) => total + audit.checklistResponses.length, 0);

    return {
      kpis: [
        { key: "total", label: "Audits", value: audits.length },
        { key: "inProgress", label: "In Progress", value: audits.filter((item) => item.status === InternalAuditStatusEnum.IN_PROGRESS).length },
        { key: "underReview", label: "Under Review", value: audits.filter((item) => item.status === InternalAuditStatusEnum.UNDER_REVIEW).length },
        { key: "completion", label: "Checklist Completion %", value: this.percent(completedResponses, Math.max(totalResponses, 1)), format: "percent" },
        { key: "paras", label: "Open Paras", value: issues.filter((item) => item.status !== "CLOSED").length }
      ],
      trends: {
        primary: this.monthlyTrend(audits.map((item) => item.createdAt)),
        secondary: this.monthlyTrend(observations.map((item) => item.createdAt))
      },
      severityDistribution: this.countBy(observations, (item) => item.severity),
      ageing: this.ageingBuckets(observations.filter((item) => !["CLOSED", "VERIFIED"].includes(item.status)).map((item) => item.dueDate)),
      branchDrilldown: this.branchDrilldown(branches, observations, [], [], audits, []),
      heatmap: this.heatmap(branches, riskMap, observations, [], []),
      reviewerProductivity: this.reviewerProductivity(
        audits.flatMap((audit) =>
          audit.assignments.map((assignment) => ({
            reviewerId: assignment.userId,
            reviewerName: assignment.user.fullName,
            completed: ["FINALIZED", "ISSUED", "CLOSED"].includes(audit.status),
            pending: ["UNDER_REVIEW", "CLARIFICATION_REQUIRED"].includes(audit.status)
          }))
        )
      ),
      highlights: {
        clarificationRequired: audits.filter((item) => item.status === InternalAuditStatusEnum.CLARIFICATION_REQUIRED).length
      }
    };
  }

  async getConcurrentAuditDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const branches = await this.getScopedBranches(filters, context);
    const branchIds = branches.map((branch) => branch.id);
    const range = this.dateRange(filters);

    const concurrentUnitFilter = {
      OR: [
        { name: { contains: "concurrent", mode: "insensitive" as const } },
        { code: { contains: "CON", mode: "insensitive" as const } },
        { processArea: { contains: "concurrent", mode: "insensitive" as const } },
        { thematicArea: { contains: "concurrent", mode: "insensitive" as const } }
      ]
    };

    const [planItems, risks, observations, capas] = await Promise.all([
      this.prisma.annualAuditPlanItem.findMany({
        where: {
          ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
          auditableUnit: concurrentUnitFilter,
          ...range.updatedAt
        },
        select: {
          branchId: true,
          status: true,
          createdAt: true,
          reviewer: { select: { id: true, fullName: true } }
        }
      }),
      this.prisma.branchRiskAssessment.findMany({
        where: {
          ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
          ...range.assessmentDate
        },
        select: {
          branchId: true,
          weightedRiskScore: true,
          concurrentIrregularityScore: true,
          assessmentDate: true
        }
      }),
      this.prisma.observation.findMany({
        where: {
          ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}),
          OR: [
            { title: { contains: "concurrent", mode: "insensitive" } },
            { department: { contains: "concurrent", mode: "insensitive" } }
          ],
          ...range.createdAt
        },
        select: {
          linkedBranchId: true,
          severity: true,
          status: true,
          dueDate: true,
          createdAt: true
        }
      }),
      this.prisma.capa.findMany({
        where: {
          ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}),
          observation: {
            OR: [
              { title: { contains: "concurrent", mode: "insensitive" } },
              { department: { contains: "concurrent", mode: "insensitive" } }
            ]
          },
          ...range.createdAt
        },
        select: {
          linkedBranchId: true,
          status: true,
          targetDate: true,
          createdAt: true
        }
      })
    ]);

    return {
      kpis: [
        { key: "reviews", label: "Scheduled Reviews", value: planItems.length },
        { key: "exceptions", label: "Concurrent Exception Pendency", value: risks.filter((item) => item.concurrentIrregularityScore >= 7).length },
        { key: "overdue", label: "Overdue Actions", value: capas.filter((item) => item.status !== CapaStatusEnum.CLOSED && this.isOverdue(item.targetDate)).length },
        { key: "riskBranches", label: "High-Risk Branches", value: risks.filter((item) => item.concurrentIrregularityScore >= 8).length }
      ],
      trends: {
        primary: this.monthlyTrend(risks.map((item) => item.assessmentDate)),
        secondary: this.monthlyTrend(observations.map((item) => item.createdAt))
      },
      severityDistribution: this.countBy(observations, (item) => item.severity),
      ageing: this.ageingBuckets(capas.filter((item) => item.status !== CapaStatusEnum.CLOSED).map((item) => item.targetDate)),
      branchDrilldown: branches.map((branch) => ({
        branchName: branch.branchName,
        regionName: branch.regionName,
        plannedReviews: planItems.filter((item) => item.branchId === branch.id).length,
        openExceptions: observations.filter((item) => item.linkedBranchId === branch.id && !["CLOSED", "VERIFIED"].includes(item.status)).length,
        riskScore: Number((risks.filter((item) => item.branchId === branch.id).reduce((sum, item) => sum + item.concurrentIrregularityScore, 0) / Math.max(risks.filter((item) => item.branchId === branch.id).length, 1)).toFixed(2))
      })),
      heatmap: branches.map((branch) => {
        const latest = risks.filter((item) => item.branchId === branch.id).sort((a, b) => b.assessmentDate.getTime() - a.assessmentDate.getTime())[0];
        return {
          branchId: branch.id,
          branchName: branch.branchName,
          regionName: branch.regionName,
          riskScore: latest?.weightedRiskScore ?? 0,
          riskCategory: branch.riskCategory,
          overdueCount: capas.filter((item) => item.linkedBranchId === branch.id && item.status !== CapaStatusEnum.CLOSED && this.isOverdue(item.targetDate)).length,
          observationCount: observations.filter((item) => item.linkedBranchId === branch.id).length
        };
      }),
      reviewerProductivity: this.reviewerProductivity(
        planItems
          .filter((item) => item.reviewer)
          .map((item) => ({
            reviewerId: item.reviewer!.id,
            reviewerName: item.reviewer!.fullName,
            completed: ["COMPLETED", "APPROVED"].includes(item.status),
            pending: !["COMPLETED", "APPROVED"].includes(item.status)
          }))
      ),
      highlights: {
        branchOutliers: risks.filter((item) => item.concurrentIrregularityScore >= 8).length
      }
    };
  }

  async getEdpIsDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const branches = await this.getScopedBranches(filters, context);
    const branchIds = branches.map((branch) => branch.id);
    const range = this.dateRange(filters);
    const riskMap = await this.latestRisk(branchIds);

    const [audits, findings] = await Promise.all([
      this.getEDPAuditExecutionDelegate().findMany({
        where: {
          ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
          ...(filters.status ? { status: filters.status as EDPAuditStatus } : {}),
          ...range.createdAt
        },
        select: {
          branchId: true,
          status: true,
          scorePercent: true,
          createdAt: true,
          assignments: {
            where: {
              assignmentRole: EDPAuditAssignmentRole.REVIEWER,
              ...(filters.reviewerUserId ? { userId: filters.reviewerUserId } : {})
            },
            select: { userId: true, user: { select: { fullName: true } } }
          }
        }
      }),
      this.getEDPAuditFindingDelegate().findMany({
        where: {
          edpAuditExecution: { ...(branchIds.length ? { branchId: { in: branchIds } } : {}) },
          ...range.createdAt
        },
        select: {
          severity: true,
          status: true,
          createdAt: true,
          edpAuditExecution: { select: { branchId: true } }
        }
      })
    ]);

    const averageScore = Number((audits.reduce((sum, item) => sum + item.scorePercent, 0) / Math.max(audits.length, 1)).toFixed(2));

    return {
      kpis: [
        { key: "total", label: "EDP / IS Audits", value: audits.length },
        { key: "score", label: "Average Score", value: averageScore, format: "percent" },
        { key: "openFindings", label: "Open Findings", value: findings.filter((item) => item.status !== "CLOSED").length },
        { key: "issued", label: "Issued Audits", value: audits.filter((item) => item.status === EDPAuditStatusEnum.ISSUED).length }
      ],
      trends: {
        primary: this.monthlyTrend(audits.map((item) => item.createdAt)),
        secondary: this.monthlyTrend(findings.map((item) => item.createdAt))
      },
      severityDistribution: this.countBy(findings, (item) => item.severity),
      ageing: this.ageingBuckets(findings.filter((item) => item.status !== "CLOSED").map((item) => item.createdAt)),
      branchDrilldown: branches.map((branch) => {
        const branchAudits = audits.filter((item) => item.branchId === branch.id);
        return {
          branchName: branch.branchName,
          regionName: branch.regionName,
          auditCount: branchAudits.length,
          openFindings: findings.filter((item) => item.edpAuditExecution.branchId === branch.id && item.status !== "CLOSED").length,
          averageScore: Number((branchAudits.reduce((sum, item) => sum + item.scorePercent, 0) / Math.max(branchAudits.length, 1)).toFixed(2))
        };
      }),
      heatmap: this.heatmap(branches, riskMap, [], [], []),
      reviewerProductivity: this.reviewerProductivity(
        audits.flatMap((audit) =>
          audit.assignments.map((assignment) => ({
            reviewerId: assignment.userId,
            reviewerName: assignment.user.fullName,
            completed: ["FINALIZED", "ISSUED", "CLOSED"].includes(audit.status),
            pending: audit.status === "UNDER_REVIEW"
          }))
        )
      ),
      highlights: {
        criticalFindings: findings.filter((item) => item.severity === "CRITICAL").length
      }
    };
  }

  async getCyberVaptDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const branches = await this.getScopedBranches(filters, context);
    const branchIds = branches.map((branch) => branch.id);
    const range = this.dateRange(filters);

    const vulnerabilities = await this.prisma.cyberVulnerability.findMany({
      where: {
        ...(branchIds.length ? { branchId: { in: branchIds } } : {}),
        ...(filters.status ? { status: filters.status as VulnerabilityStatus } : {}),
        ...(filters.severity ? { severity: filters.severity as VulnerabilitySeverity } : {}),
        ...(filters.ownerUserId ? { remediationOwnerUserId: filters.ownerUserId } : {}),
        ...range.createdAt
      },
      select: {
        branchId: true,
        severity: true,
        status: true,
        targetClosureDate: true,
        createdAt: true,
        remediationOwner: { select: { id: true, fullName: true } }
      }
    });

    return {
      kpis: [
        { key: "total", label: "Vulnerabilities", value: vulnerabilities.length },
        { key: "critical", label: "Critical Open", value: vulnerabilities.filter((item) => item.severity === "CRITICAL" && item.status !== VulnerabilityStatusEnum.CLOSED).length },
        { key: "overdue", label: "Overdue", value: vulnerabilities.filter((item) => item.status !== VulnerabilityStatusEnum.CLOSED && this.isOverdue(item.targetClosureDate)).length },
        { key: "retestPending", label: "Retest Pending", value: vulnerabilities.filter((item) => item.status === VulnerabilityStatusEnum.RETEST_PENDING).length }
      ],
      trends: {
        primary: this.monthlyTrend(vulnerabilities.map((item) => item.createdAt))
      },
      severityDistribution: this.countBy(vulnerabilities, (item) => item.severity),
      ageing: this.ageingBuckets(vulnerabilities.filter((item) => item.status !== VulnerabilityStatusEnum.CLOSED).map((item) => item.targetClosureDate)),
      branchDrilldown: branches.map((branch) => ({
        branchName: branch.branchName,
        regionName: branch.regionName,
        openVulnerabilities: vulnerabilities.filter((item) => item.branchId === branch.id && item.status !== VulnerabilityStatusEnum.CLOSED).length,
        criticalOpen: vulnerabilities.filter((item) => item.branchId === branch.id && item.severity === "CRITICAL" && item.status !== VulnerabilityStatusEnum.CLOSED).length,
        overdue: vulnerabilities.filter((item) => item.branchId === branch.id && item.status !== VulnerabilityStatusEnum.CLOSED && this.isOverdue(item.targetClosureDate)).length
      })),
      heatmap: branches.map((branch) => ({
        branchId: branch.id,
        branchName: branch.branchName,
        regionName: branch.regionName,
        riskScore: vulnerabilities.filter((item) => item.branchId === branch.id && item.severity === "CRITICAL").length * 25,
        riskCategory: branch.riskCategory,
        criticalCount: vulnerabilities.filter((item) => item.branchId === branch.id && item.severity === "CRITICAL" && item.status !== VulnerabilityStatusEnum.CLOSED).length,
        overdueCount: vulnerabilities.filter((item) => item.branchId === branch.id && item.status !== VulnerabilityStatusEnum.CLOSED && this.isOverdue(item.targetClosureDate)).length
      })),
      reviewerProductivity: this.reviewerProductivity(
        vulnerabilities.map((item) => ({
          reviewerId: item.remediationOwner.id,
          reviewerName: item.remediationOwner.fullName,
          completed: item.status === VulnerabilityStatusEnum.CLOSED,
          pending: item.status !== VulnerabilityStatusEnum.CLOSED
        }))
      ),
      highlights: {
        criticalAlerts: vulnerabilities.filter((item) => item.severity === "CRITICAL" && item.status !== VulnerabilityStatusEnum.CLOSED).slice(0, 10)
      }
    };
  }

  async getCapaDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const branches = await this.getScopedBranches(filters, context);
    const branchIds = branches.map((branch) => branch.id);
    const range = this.dateRange(filters);

    const capas = await this.prisma.capa.findMany({
      where: {
        ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}),
        ...(filters.status ? { status: filters.status as CapaStatus } : {}),
        ...(filters.ownerUserId ? { actionOwnerUserId: filters.ownerUserId } : {}),
        ...range.createdAt
      },
      select: {
        linkedBranchId: true,
        status: true,
        targetDate: true,
        createdAt: true,
        actionOwner: { select: { id: true, fullName: true } },
        observation: { select: { severity: true, repeatFindingFlag: true } }
      }
    });

    return {
      kpis: [
        { key: "total", label: "Total CAPA", value: capas.length },
        { key: "overdue", label: "Overdue CAPA", value: capas.filter((item) => item.status !== CapaStatusEnum.CLOSED && this.isOverdue(item.targetDate)).length },
        { key: "ownerPendency", label: "Owner-Wise Pendency", value: this.reviewerProductivity(capas.map((item) => ({ reviewerId: item.actionOwner.id, reviewerName: item.actionOwner.fullName, completed: item.status === CapaStatusEnum.CLOSED, pending: item.status !== CapaStatusEnum.CLOSED }))).length },
        { key: "highRisk", label: "High-Risk CAPA", value: capas.filter((item) => ["HIGH", "CRITICAL"].includes(item.observation.severity)).length }
      ],
      trends: {
        primary: this.monthlyTrend(capas.map((item) => item.createdAt))
      },
      severityDistribution: this.countBy(capas, (item) => item.observation.severity),
      ageing: this.ageingBuckets(capas.filter((item) => item.status !== CapaStatusEnum.CLOSED).map((item) => item.targetDate)),
      branchDrilldown: branches.map((branch) => ({
        branchName: branch.branchName,
        regionName: branch.regionName,
        totalCapas: capas.filter((item) => item.linkedBranchId === branch.id).length,
        overdueCapas: capas.filter((item) => item.linkedBranchId === branch.id && item.status !== CapaStatusEnum.CLOSED && this.isOverdue(item.targetDate)).length,
        highRiskCapas: capas.filter((item) => item.linkedBranchId === branch.id && ["HIGH", "CRITICAL"].includes(item.observation.severity)).length
      })),
      heatmap: branches.map((branch) => ({
        branchId: branch.id,
        branchName: branch.branchName,
        regionName: branch.regionName,
        riskScore: capas.filter((item) => item.linkedBranchId === branch.id && ["HIGH", "CRITICAL"].includes(item.observation.severity)).length * 15,
        riskCategory: branch.riskCategory,
        overdueCount: capas.filter((item) => item.linkedBranchId === branch.id && item.status !== CapaStatusEnum.CLOSED && this.isOverdue(item.targetDate)).length
      })),
      reviewerProductivity: this.reviewerProductivity(
        capas.map((item) => ({
          reviewerId: item.actionOwner.id,
          reviewerName: item.actionOwner.fullName,
          completed: item.status === CapaStatusEnum.CLOSED,
          pending: item.status !== CapaStatusEnum.CLOSED
        }))
      ),
      highlights: {
        repeatNonCompliance: capas.filter((item) => item.observation.repeatFindingFlag).length
      }
    };
  }

  async getBranchRiskDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const branches = await this.getScopedBranches(filters, context);
    const branchIds = branches.map((branch) => branch.id);
    const riskMap = await this.latestRisk(branchIds);

    const observations = await this.prisma.observation.findMany({
      where: { ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}) },
      select: { linkedBranchId: true, severity: true, status: true, dueDate: true }
    });

    return {
      kpis: [
        { key: "highRisk", label: "High-Risk Branches", value: Array.from(riskMap.values()).filter((item) => item.weightedRiskScore >= 70).length },
        { key: "avgRisk", label: "Average Risk Score", value: Number((Array.from(riskMap.values()).reduce((sum, item) => sum + item.weightedRiskScore, 0) / Math.max(riskMap.size, 1)).toFixed(2)), format: "percent" },
        { key: "criticalObs", label: "Critical Observations", value: observations.filter((item) => item.severity === "CRITICAL").length }
      ],
      trends: { primary: this.monthlyTrend(Array.from(riskMap.values()).map((item) => item.assessmentDate)) },
      severityDistribution: this.countBy(observations, (item) => item.severity),
      ageing: this.ageingBuckets(observations.filter((item) => !["CLOSED", "VERIFIED"].includes(item.status)).map((item) => item.dueDate)),
      branchDrilldown: branches.map((branch) => ({
        branchName: branch.branchName,
        regionName: branch.regionName,
        riskScore: Number((riskMap.get(branch.id)?.weightedRiskScore ?? 0).toFixed(2)),
        recommendedFrequency: riskMap.get(branch.id)?.recommendedFrequency ?? null,
        criticalObservations: observations.filter((item) => item.linkedBranchId === branch.id && item.severity === "CRITICAL").length
      })),
      heatmap: this.heatmap(branches, riskMap, observations, [], []),
      reviewerProductivity: [],
      highlights: {
        topRiskDrivers: branches
          .map((branch) => ({
            branchName: branch.branchName,
            concurrentIrregularityScore: riskMap.get(branch.id)?.concurrentIrregularityScore ?? 0,
            cyberIncidentScore: riskMap.get(branch.id)?.cyberIncidentScore ?? 0,
            staffShortageScore: riskMap.get(branch.id)?.staffShortageScore ?? 0
          }))
          .sort((left, right) => right.concurrentIrregularityScore + right.cyberIncidentScore + right.staffShortageScore - (left.concurrentIrregularityScore + left.cyberIncidentScore + left.staffShortageScore))
          .slice(0, 10)
      }
    };
  }

  async getComplianceDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const branches = await this.getScopedBranches(filters, context);
    const branchIds = branches.map((branch) => branch.id);
    const range = this.dateRange(filters);
    const riskMap = await this.latestRisk(branchIds);

    const [documents, observationMappings, checklistMappings, observations] = await Promise.all([
      this.prisma.regulatoryDocument.findMany({
        where: {
          ...(filters.status ? { status: filters.status as RepositoryDocumentStatus } : {}),
          ...range.createdAt
        },
        select: { category: true, status: true, createdAt: true }
      }),
      this.prisma.observationClauseMapping.findMany({
        where: { observation: { ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}) } },
        select: {
          createdAt: true,
          observation: { select: { linkedBranchId: true, severity: true, status: true, dueDate: true } }
        }
      }),
      this.prisma.checklistClauseMapping.findMany({ select: { createdAt: true } }),
      this.prisma.observation.findMany({
        where: {
          ...(branchIds.length ? { linkedBranchId: { in: branchIds } } : {}),
          OR: [{ linkedRegulatoryReferences: { isEmpty: false } }, { repositoryClauseMappings: { some: {} } }],
          ...range.createdAt
        },
        select: { linkedBranchId: true, severity: true, status: true, dueDate: true, createdAt: true }
      })
    ]);

    return {
      kpis: [
        { key: "docs", label: "Repository Documents", value: documents.length },
        { key: "published", label: "Published", value: documents.filter((item) => item.status === "PUBLISHED").length },
        { key: "obsMap", label: "Observation Mappings", value: observationMappings.length },
        { key: "checkMap", label: "Checklist Mappings", value: checklistMappings.length }
      ],
      trends: {
        primary: this.monthlyTrend(documents.map((item) => item.createdAt)),
        secondary: this.monthlyTrend(observationMappings.map((item) => item.createdAt))
      },
      severityDistribution: this.countBy(observations, (item) => item.severity),
      ageing: this.ageingBuckets(observations.filter((item) => !["CLOSED", "VERIFIED"].includes(item.status)).map((item) => item.dueDate)),
      branchDrilldown: branches.map((branch) => ({
        branchName: branch.branchName,
        regionName: branch.regionName,
        mappedObservations: observations.filter((item) => item.linkedBranchId === branch.id).length,
        overdueComplianceItems: observations.filter((item) => item.linkedBranchId === branch.id && !["CLOSED", "VERIFIED"].includes(item.status) && this.isOverdue(item.dueDate)).length
      })),
      heatmap: this.heatmap(branches, riskMap, observations, [], []),
      reviewerProductivity: [],
      highlights: {
        repositoryMix: this.countBy(documents, (item) => item.category),
        complianceLinkageCoverage: this.percent(observationMappings.length, Math.max(observations.length, 1))
      }
    };
  }

  async getAuditCommitteeDashboard(filters: DashboardFilterDto, context: ServiceContext) {
    const executive = await this.getExecutiveDashboard(filters, context);
    const approvalQueue = await this.prisma.workflowApprovalRequest.findMany({
      where: { status: { in: [WorkflowApprovalStatus.PENDING, WorkflowApprovalStatus.ESCALATED] } },
      select: { id: true, module: true, actionLabel: true, submittedAt: true, slaDueAt: true }
    });

    return {
      ...executive,
      kpis: [...executive.kpis, { key: "pendingApprovals", label: "Pending Approvals", value: approvalQueue.length }],
      highlights: {
        ...(executive.highlights ?? {}),
        pendingQueue: approvalQueue.slice(0, 10).map((item) => ({
          id: item.id,
          module: item.module,
          actionLabel: item.actionLabel,
          ageingDays: this.daysSince(item.submittedAt),
          slaBreached: item.slaDueAt ? this.isOverdue(item.slaDueAt) : false
        }))
      }
    };
  }

  private async getScopedBranches(filters: DashboardFilterDto, context: ServiceContext): Promise<ScopedBranch[]> {
    if (filters.branchId && context.actorBranchIds.length > 0 && !context.actorBranchIds.includes(filters.branchId)) {
      throw new AppError("Access to the requested branch is not allowed", StatusCodes.FORBIDDEN, "BRANCH_ACCESS_DENIED");
    }

    return this.prisma.branch.findMany({
      where: {
        isActive: true,
        ...(filters.branchId ? { id: filters.branchId } : {}),
        ...(filters.regionId ? { regionId: filters.regionId } : {}),
        ...(context.actorBranchIds.length > 0 ? { id: { in: context.actorBranchIds } } : {})
      },
      select: {
        id: true,
        branchName: true,
        regionName: true,
        riskCategory: true
      },
      orderBy: { branchName: "asc" }
    });
  }

  private dateRange(filters: DashboardFilterDto) {
    const fromDate = filters.fromDate ? new Date(filters.fromDate) : undefined;
    const toDate = filters.toDate ? new Date(filters.toDate) : undefined;
    if (toDate) {
      toDate.setHours(23, 59, 59, 999);
    }
    const range = fromDate || toDate ? { gte: fromDate, lte: toDate } : undefined;
    return {
      createdAt: range ? { createdAt: range } : {},
      updatedAt: range ? { updatedAt: range } : {},
      assessmentDate: range ? { assessmentDate: range } : {}
    };
  }

  private async latestRisk(branchIds: string[]) {
    const rows = await this.prisma.branchRiskAssessment.findMany({
      where: { ...(branchIds.length ? { branchId: { in: branchIds } } : {}) },
      select: {
        branchId: true,
        weightedRiskScore: true,
        recommendedFrequency: true,
        assessmentDate: true,
        concurrentIrregularityScore: true,
        cyberIncidentScore: true,
        staffShortageScore: true
      },
      orderBy: { assessmentDate: "desc" }
    });

    const map = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      if (!map.has(row.branchId)) {
        map.set(row.branchId, row);
      }
    }
    return map;
  }

  private monthlyTrend(dates: Date[], months = 6): TrendPoint[] {
    const formatter = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" });
    const labels: string[] = [];
    const counts = new Map<string, number>();

    for (let index = months - 1; index >= 0; index -= 1) {
      const point = new Date();
      point.setDate(1);
      point.setMonth(point.getMonth() - index);
      const label = formatter.format(point);
      labels.push(label);
      counts.set(label, 0);
    }

    for (const date of dates) {
      const label = formatter.format(new Date(date.getFullYear(), date.getMonth(), 1));
      if (counts.has(label)) {
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }

    return labels.map((label) => ({ label, value: counts.get(label) ?? 0 }));
  }

  private countBy<T>(items: T[], selector: (item: T) => string): DistributionPoint[] {
    const counts = new Map<string, number>();
    for (const item of items) {
      const key = selector(item);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([label, value]) => ({ label: this.pretty(label), value }));
  }

  private mergeDistributions(...parts: DistributionPoint[][]): DistributionPoint[] {
    const merged = new Map<string, number>();
    for (const part of parts) {
      for (const item of part) {
        merged.set(item.label, (merged.get(item.label) ?? 0) + item.value);
      }
    }
    return Array.from(merged.entries()).map(([label, value]) => ({ label, value }));
  }

  private ageingBuckets(dates: Date[]): DistributionPoint[] {
    const buckets: Record<string, number> = {
      "0-30 Days": 0,
      "31-60 Days": 0,
      "61-90 Days": 0,
      "90+ Days": 0
    };

    for (const date of dates) {
      const age = this.daysSince(date);
      if (age <= 30) buckets["0-30 Days"] += 1;
      else if (age <= 60) buckets["31-60 Days"] += 1;
      else if (age <= 90) buckets["61-90 Days"] += 1;
      else buckets["90+ Days"] += 1;
    }

    return Object.entries(buckets).map(([label, value]) => ({ label, value }));
  }

  private branchDrilldown(
    branches: ScopedBranch[],
    observations: Array<{ linkedBranchId: string; status: string }>,
    capas: Array<{ linkedBranchId: string; status: string; targetDate: Date }>,
    vulnerabilities: Array<{ branchId: string; severity: string; status: string }>,
    internalAudits: Array<{ branchId: string }>,
    edpAudits: Array<{ branchId: string }>
  ) {
    return branches.map((branch) => ({
      branchName: branch.branchName,
      regionName: branch.regionName,
      internalAudits: internalAudits.filter((item) => item.branchId === branch.id).length,
      edpAudits: edpAudits.filter((item) => item.branchId === branch.id).length,
      openObservations: observations.filter((item) => item.linkedBranchId === branch.id && !["CLOSED", "VERIFIED"].includes(item.status)).length,
      overdueCapas: capas.filter((item) => item.linkedBranchId === branch.id && item.status !== CapaStatusEnum.CLOSED && this.isOverdue(item.targetDate)).length,
      criticalVulnerabilities: vulnerabilities.filter((item) => item.branchId === branch.id && item.severity === "CRITICAL" && item.status !== VulnerabilityStatusEnum.CLOSED).length
    }));
  }

  private heatmap(
    branches: ScopedBranch[],
    riskMap: Map<string, { weightedRiskScore: number }>,
    observations: Array<{ linkedBranchId: string }>,
    capas: Array<{ linkedBranchId: string; status: string; targetDate: Date }>,
    vulnerabilities: Array<{ branchId: string; severity: string; status: string }>
  ) {
    return branches.map((branch) => ({
      branchId: branch.id,
      branchName: branch.branchName,
      regionName: branch.regionName,
      riskScore: Number((riskMap.get(branch.id)?.weightedRiskScore ?? 0).toFixed(2)),
      riskCategory: branch.riskCategory,
      observationCount: observations.filter((item) => item.linkedBranchId === branch.id).length,
      overdueCount: capas.filter((item) => item.linkedBranchId === branch.id && item.status !== CapaStatusEnum.CLOSED && this.isOverdue(item.targetDate)).length,
      criticalCount: vulnerabilities.filter((item) => item.branchId === branch.id && item.severity === "CRITICAL" && item.status !== VulnerabilityStatusEnum.CLOSED).length
    }));
  }

  private reviewerProductivity(rows: ReviewerRow[]) {
    const map = new Map<string, { reviewerId: string; reviewerName: string; assigned: number; completed: number; pending: number }>();
    for (const row of rows) {
      const entry = map.get(row.reviewerId) ?? { reviewerId: row.reviewerId, reviewerName: row.reviewerName, assigned: 0, completed: 0, pending: 0 };
      entry.assigned += 1;
      entry.completed += row.completed ? 1 : 0;
      entry.pending += row.pending ? 1 : 0;
      map.set(row.reviewerId, entry);
    }
    return Array.from(map.values()).sort((left, right) => right.assigned - left.assigned).slice(0, 10);
  }

  private percent(value: number, total: number) {
    return Number(((value / total) * 100).toFixed(2));
  }

  private isOverdue(date: Date) {
    return date.getTime() < Date.now();
  }

  private daysSince(date: Date) {
    return Math.max(Math.floor((Date.now() - date.getTime()) / 86400000), 0);
  }

  private pretty(value: string) {
    return value
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/\b\w/g, (character) => character.toUpperCase());
  }
}
