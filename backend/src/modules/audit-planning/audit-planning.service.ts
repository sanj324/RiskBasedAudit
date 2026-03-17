import type {
  AnnualAuditPlan,
  AnnualAuditPlanItem,
  Prisma,
  PrismaClient
} from "@prisma/client";
import {
  AnnualPlanItemStatus,
  AnnualPlanStatus,
  AuditNature,
  BranchRiskCategory,
  FrequencyModel,
  RecordStatus,
  UniverseClassification
} from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import type {
  AnnualPlanQueryDto,
  AuditUniverseQueryDto,
  CreateAuditableUnitDto,
  CreateAnnualPlanDto,
  GenerateAnnualPlanDto,
  RiskAssessmentDto,
  UpdateAnnualPlanDto
} from "./audit-planning.validation";
import { RiskScoreService } from "./risk-score.service";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
};

export class AuditPlanningService {
  private readonly riskScoreService: RiskScoreService;

  constructor(private readonly prisma: PrismaClient) {
    this.riskScoreService = new RiskScoreService();
  }

  async listAuditUniverse(query: AuditUniverseQueryDto) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });

    const where: Prisma.AuditableUnitWhereInput = {
      ...(query.search
        ? {
            OR: [
              { code: { contains: query.search, mode: "insensitive" } },
              { name: { contains: query.search, mode: "insensitive" } },
              { auditableEntityType: { contains: query.search, mode: "insensitive" } },
              { thematicArea: { contains: query.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(query.classification ? { classification: query.classification as UniverseClassification } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
      ...(query.status ? { status: query.status as RecordStatus } : {}),
      ...(query.frequencyModel ? { frequencyModel: query.frequencyModel as FrequencyModel } : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditableUnit.findMany({
        where,
        include: {
          branch: true,
          reviewer: {
            select: { id: true, fullName: true, email: true }
          },
          riskAssessments: {
            orderBy: [{ assessmentYear: "desc" }, { assessmentDate: "desc" }],
            take: 1
          }
        },
        orderBy: [{ updatedAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.auditableUnit.count({ where })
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

  async createAuditableUnit(payload: CreateAuditableUnitDto) {
    const existingUnit = await this.prisma.auditableUnit.findUnique({
      where: { code: payload.code }
    });

    if (existingUnit) {
      throw new AppError("Auditable unit code already exists", StatusCodes.CONFLICT, "AUDIT_UNIVERSE_CODE_EXISTS");
    }

    return this.prisma.auditableUnit.create({
      data: {
        organizationId: payload.organizationId,
        branchId: payload.branchId ?? null,
        code: payload.code,
        name: payload.name,
        classification: payload.classification as UniverseClassification,
        auditableEntityType: payload.auditableEntityType,
        productLine: payload.productLine ?? null,
        processArea: payload.processArea ?? null,
        thematicArea: payload.thematicArea ?? null,
        frequencyModel: payload.frequencyModel as FrequencyModel,
        reviewerUserId: payload.reviewerUserId ?? null,
        manpowerDays: payload.manpowerDays,
        isThematicEligible: payload.isThematicEligible,
        isSurpriseEligible: payload.isSurpriseEligible,
        concurrentIrregularityScore: payload.concurrentIrregularityScore,
        cyberExposureScore: payload.cyberExposureScore,
        status: payload.status as RecordStatus
      },
      include: {
        branch: true,
        reviewer: {
          select: { id: true, fullName: true }
        }
      }
    });
  }

  async createRiskAssessment(payload: RiskAssessmentDto, actorUserId: string) {
    const weightedRiskScore = this.riskScoreService.calculateWeightedRiskScore(payload);
    const recommendedFrequency = this.riskScoreService.deriveRecommendedFrequency(weightedRiskScore);
    const riskBand = this.riskScoreService.deriveRiskBand(weightedRiskScore);

    const result = await this.prisma.$transaction(async (tx) => {
      const assessment = await tx.branchRiskAssessment.create({
        data: {
          branchId: payload.branchId,
          auditableUnitId: payload.auditableUnitId ?? null,
          assessmentYear: payload.assessmentYear,
          branchSizeScore: payload.branchSizeScore,
          businessVolumeScore: payload.businessVolumeScore,
          fraudHistoryScore: payload.fraudHistoryScore,
          npaTrendScore: payload.npaTrendScore,
          previousAuditSeverityScore: payload.previousAuditSeverityScore,
          cyberIncidentScore: payload.cyberIncidentScore,
          concurrentIrregularityScore: payload.concurrentIrregularityScore,
          staffShortageScore: payload.staffShortageScore,
          cashOperationRiskScore: payload.cashOperationRiskScore,
          weightedRiskScore,
          recommendedFrequency,
          assessedByUserId: actorUserId,
          assessmentDate: new Date(),
          remarks: payload.remarks ?? null
        },
        include: {
          branch: true,
          auditableUnit: true
        }
      });

      await tx.branch.update({
        where: { id: payload.branchId },
        data: {
          riskCategory: riskBand as BranchRiskCategory
        }
      });

      if (payload.auditableUnitId) {
        await tx.auditableUnit.update({
          where: { id: payload.auditableUnitId },
          data: {
            frequencyModel: recommendedFrequency,
            concurrentIrregularityScore: payload.concurrentIrregularityScore,
            cyberExposureScore: payload.cyberIncidentScore
          }
        });
      }

      return assessment;
    });

    return {
      ...result,
      riskBand
    };
  }

  async listRiskAssessments(planYear?: number) {
    return this.prisma.branchRiskAssessment.findMany({
      where: planYear ? { assessmentYear: planYear } : undefined,
      include: {
        branch: true,
        auditableUnit: true,
        assessedBy: {
          select: { id: true, fullName: true }
        }
      },
      orderBy: [{ weightedRiskScore: "desc" }, { assessmentDate: "desc" }]
    });
  }

  async listAnnualPlans(query: AnnualPlanQueryDto) {
    const pagination = getPagination({ page: query.page, pageSize: query.pageSize });
    const where: Prisma.AnnualAuditPlanWhereInput = {
      ...(query.planYear ? { planYear: query.planYear } : {}),
      ...(query.status ? { status: query.status as AnnualPlanStatus } : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.annualAuditPlan.findMany({
        where,
        include: {
          preparedBy: { select: { id: true, fullName: true } },
          reviewedBy: { select: { id: true, fullName: true } },
          approvedBy: { select: { id: true, fullName: true } },
          items: {
            include: {
              auditableUnit: true,
              branch: true,
              reviewer: { select: { id: true, fullName: true } }
            }
          }
        },
        orderBy: [{ planYear: "desc" }, { createdAt: "desc" }],
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.annualAuditPlan.count({ where })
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

  async getAnnualPlan(planId: string) {
    const plan = await this.prisma.annualAuditPlan.findUnique({
      where: { id: planId },
      include: {
        preparedBy: { select: { id: true, fullName: true } },
        reviewedBy: { select: { id: true, fullName: true } },
        approvedBy: { select: { id: true, fullName: true } },
        items: {
          include: {
            auditableUnit: true,
            branch: true,
            reviewer: { select: { id: true, fullName: true } }
          },
          orderBy: [{ calculatedRiskScore: "desc" }, { plannedStartDate: "asc" }]
        }
      }
    });

    if (!plan) {
      throw new AppError("Annual audit plan not found", StatusCodes.NOT_FOUND, "ANNUAL_PLAN_NOT_FOUND");
    }

    return plan;
  }

  async createAnnualPlan(payload: CreateAnnualPlanDto, context: ServiceContext) {
    return this.prisma.annualAuditPlan.create({
      data: {
        code: payload.code,
        planYear: payload.planYear,
        title: payload.title,
        preparedByUserId: context.actorUserId,
        reviewedByUserId: payload.reviewedByUserId ?? null,
        scheduleStartDate: payload.scheduleStartDate ? new Date(payload.scheduleStartDate) : null,
        scheduleEndDate: payload.scheduleEndDate ? new Date(payload.scheduleEndDate) : null
      },
      include: {
        preparedBy: { select: { id: true, fullName: true } },
        reviewedBy: { select: { id: true, fullName: true } }
      }
    });
  }

  async generateAnnualPlan(payload: GenerateAnnualPlanDto, context: ServiceContext) {
    const universeFilter: Prisma.AuditableUnitWhereInput = {
      status: RecordStatus.ACTIVE,
      ...(payload.classification
        ? { classification: payload.classification as UniverseClassification }
        : {})
    };

    const auditableUnits = await this.prisma.auditableUnit.findMany({
      where: universeFilter,
      include: {
        branch: true,
        reviewer: { select: { id: true, fullName: true } },
        riskAssessments: {
          where: { assessmentYear: payload.planYear },
          orderBy: [{ weightedRiskScore: "desc" }, { assessmentDate: "desc" }],
          take: 1
        }
      }
    });

    const eligibleUnits = auditableUnits
      .map((unit) => {
        const assessment = unit.riskAssessments[0];
        const calculatedRiskScore = assessment?.weightedRiskScore ?? 0;
        return { unit, assessment, calculatedRiskScore };
      })
      .filter(({ unit, calculatedRiskScore }) => {
        if (unit.classification === UniverseClassification.THEMATIC && !payload.includeThematicAudits) {
          return false;
        }

        if (calculatedRiskScore < payload.minimumRiskScore && !(payload.includeSurpriseAudits && unit.isSurpriseEligible)) {
          return false;
        }

        return true;
      })
      .sort((left, right) => right.calculatedRiskScore - left.calculatedRiskScore);

    const plan = await this.prisma.$transaction(async (tx) => {
      const createdPlan = await tx.annualAuditPlan.create({
        data: {
          code: payload.code,
          planYear: payload.planYear,
          title: payload.title,
          preparedByUserId: context.actorUserId,
          reviewedByUserId: payload.reviewedByUserId ?? null,
          scheduleStartDate: payload.scheduleStartDate ? new Date(payload.scheduleStartDate) : null,
          scheduleEndDate: payload.scheduleEndDate ? new Date(payload.scheduleEndDate) : null,
          totalUnits: eligibleUnits.length,
          totalManpowerDays: eligibleUnits.reduce((sum, item) => sum + item.unit.manpowerDays, 0)
        }
      });

      for (const [index, entry] of eligibleUnits.entries()) {
        const plannedMonth = (index % 12) + 1;
        const plannedQuarter = `Q${Math.ceil(plannedMonth / 3)}` as "Q1" | "Q2" | "Q3" | "Q4";
        const auditNature = this.resolveAuditNature(entry.unit, entry.calculatedRiskScore, payload);

        await tx.annualAuditPlanItem.create({
          data: {
            annualAuditPlanId: createdPlan.id,
            auditableUnitId: entry.unit.id,
            branchId: entry.unit.branchId ?? null,
            reviewerUserId: entry.unit.reviewerUserId ?? null,
            auditNature,
            frequencyModel: entry.assessment?.recommendedFrequency ?? entry.unit.frequencyModel,
            calculatedRiskScore: entry.calculatedRiskScore,
            manpowerDays: entry.unit.manpowerDays,
            scheduledMonth: plannedMonth,
            scheduledQuarter: plannedQuarter,
            plannedStartDate: new Date(Date.UTC(payload.planYear, plannedMonth - 1, 5)),
            plannedEndDate: new Date(Date.UTC(payload.planYear, plannedMonth - 1, 5 + entry.unit.manpowerDays)),
            status: AnnualPlanItemStatus.PLANNED,
            rationale: this.buildPlanningRationale(entry.unit, entry.assessment?.weightedRiskScore ?? 0, auditNature)
          }
        });
      }

      return tx.annualAuditPlan.findUniqueOrThrow({
        where: { id: createdPlan.id },
        include: {
          items: {
            include: { auditableUnit: true, branch: true, reviewer: { select: { id: true, fullName: true } } }
          }
        }
      });
    });

    return plan;
  }

  async updateAnnualPlan(planId: string, payload: UpdateAnnualPlanDto) {
    const currentPlan = await this.prisma.annualAuditPlan.findUnique({
      where: { id: planId },
      include: { items: true }
    });

    if (!currentPlan) {
      throw new AppError("Annual audit plan not found", StatusCodes.NOT_FOUND, "ANNUAL_PLAN_NOT_FOUND");
    }

    if (currentPlan.status === AnnualPlanStatus.APPROVED) {
      throw new AppError("Approved plans cannot be edited", StatusCodes.BAD_REQUEST, "ANNUAL_PLAN_LOCKED");
    }

    return this.prisma.$transaction(async (tx) => {
      if (payload.items) {
        await tx.annualAuditPlanItem.deleteMany({
          where: { annualAuditPlanId: planId }
        });

        for (const item of payload.items) {
          await tx.annualAuditPlanItem.create({
            data: {
              annualAuditPlanId: planId,
              auditableUnitId: item.auditableUnitId,
              branchId: item.branchId ?? null,
              reviewerUserId: item.reviewerUserId ?? null,
              auditNature: item.auditNature as AuditNature,
              frequencyModel: item.frequencyModel as FrequencyModel,
              calculatedRiskScore: item.calculatedRiskScore,
              manpowerDays: item.manpowerDays,
              scheduledMonth: item.scheduledMonth ?? null,
              scheduledQuarter: item.scheduledQuarter ?? null,
              plannedStartDate: item.plannedStartDate ? new Date(item.plannedStartDate) : null,
              plannedEndDate: item.plannedEndDate ? new Date(item.plannedEndDate) : null,
              rationale: item.rationale ?? null
            }
          });
        }
      }

      const totalUnits = payload.items?.length ?? currentPlan.items.length;
      const totalManpowerDays =
        payload.items?.reduce((sum, item) => sum + item.manpowerDays, 0) ??
        currentPlan.items.reduce((sum, item) => sum + item.manpowerDays, 0);

      return tx.annualAuditPlan.update({
        where: { id: planId },
        data: {
          title: payload.title,
          reviewedByUserId: payload.reviewedByUserId ?? undefined,
          scheduleStartDate: payload.scheduleStartDate ? new Date(payload.scheduleStartDate) : undefined,
          scheduleEndDate: payload.scheduleEndDate ? new Date(payload.scheduleEndDate) : undefined,
          totalUnits,
          totalManpowerDays,
          status: AnnualPlanStatus.DRAFT
        },
        include: {
          items: {
            include: { auditableUnit: true, branch: true, reviewer: { select: { id: true, fullName: true } } }
          }
        }
      });
    });
  }

  async submitPlan(planId: string, context: ServiceContext) {
    const plan = await this.getAnnualPlan(planId);

    if (plan.preparedByUserId !== context.actorUserId) {
      throw new AppError("Only the plan maker can submit the plan", StatusCodes.FORBIDDEN, "FORBIDDEN");
    }

    if (plan.items.length === 0) {
      throw new AppError("Cannot submit a plan without planned items", StatusCodes.BAD_REQUEST, "EMPTY_PLAN");
    }

    return this.prisma.annualAuditPlan.update({
      where: { id: planId },
      data: {
        status: AnnualPlanStatus.PENDING_APPROVAL,
        submittedAt: new Date()
      }
    });
  }

  async approvePlan(planId: string, reviewRemarks: string, context: ServiceContext) {
    const plan = await this.getAnnualPlan(planId);

    if (plan.preparedByUserId === context.actorUserId) {
      throw new AppError("Maker cannot approve their own plan", StatusCodes.FORBIDDEN, "MAKER_CHECKER_VIOLATION");
    }

    if (plan.status !== AnnualPlanStatus.PENDING_APPROVAL) {
      throw new AppError("Plan must be pending approval", StatusCodes.BAD_REQUEST, "INVALID_PLAN_STATE");
    }

    return this.prisma.annualAuditPlan.update({
      where: { id: planId },
      data: {
        status: AnnualPlanStatus.APPROVED,
        approvedByUserId: context.actorUserId,
        approvedAt: new Date(),
        rejectionRemarks: reviewRemarks
      }
    });
  }

  async rejectPlan(planId: string, reviewRemarks: string, context: ServiceContext) {
    const plan = await this.getAnnualPlan(planId);

    if (plan.preparedByUserId === context.actorUserId) {
      throw new AppError("Maker cannot review their own plan", StatusCodes.FORBIDDEN, "MAKER_CHECKER_VIOLATION");
    }

    if (plan.status !== AnnualPlanStatus.PENDING_APPROVAL) {
      throw new AppError("Plan must be pending approval", StatusCodes.BAD_REQUEST, "INVALID_PLAN_STATE");
    }

    return this.prisma.annualAuditPlan.update({
      where: { id: planId },
      data: {
        status: AnnualPlanStatus.REJECTED,
        approvedByUserId: context.actorUserId,
        rejectionRemarks: reviewRemarks
      }
    });
  }

  async getPlanningDashboard(planYear?: number) {
    const effectiveYear = planYear ?? new Date().getUTCFullYear();
    const plans = await this.prisma.annualAuditPlan.findMany({
      where: { planYear: effectiveYear },
      include: {
        items: {
          include: {
            branch: true
          }
        }
      }
    });

    const items = plans.flatMap((plan) => plan.items);
    const overdueItems = items.filter((item) => {
      if (!item.plannedEndDate) {
        return false;
      }
      return item.status !== AnnualPlanItemStatus.COMPLETED && item.plannedEndDate < new Date();
    });

    return {
      summary: {
        planYear: effectiveYear,
        totalPlans: plans.length,
        approvedPlans: plans.filter((plan) => plan.status === AnnualPlanStatus.APPROVED).length,
        pendingApprovalPlans: plans.filter((plan) => plan.status === AnnualPlanStatus.PENDING_APPROVAL).length,
        totalPlannedAudits: items.length,
        totalManpowerDays: items.reduce((sum, item) => sum + item.manpowerDays, 0),
        overdueAuditPlans: overdueItems.length,
        thematicAudits: items.filter((item) => item.auditNature === AuditNature.THEMATIC).length,
        surpriseAudits: items.filter((item) => item.auditNature === AuditNature.SURPRISE).length
      },
      overdueItems: overdueItems.slice(0, 10),
      monthlySchedule: items.reduce<Record<string, number>>((accumulator, item) => {
        const key = item.scheduledMonth ? `M${item.scheduledMonth}` : "UNSCHEDULED";
        accumulator[key] = (accumulator[key] ?? 0) + 1;
        return accumulator;
      }, {})
    };
  }

  private resolveAuditNature(
    unit: { classification: UniverseClassification; isThematicEligible: boolean; isSurpriseEligible: boolean },
    weightedRiskScore: number,
    payload: GenerateAnnualPlanDto
  ): AuditNature {
    if (payload.includeSurpriseAudits && unit.isSurpriseEligible && weightedRiskScore >= 75) {
      return AuditNature.SURPRISE;
    }
    if (payload.includeThematicAudits && (unit.classification === UniverseClassification.THEMATIC || unit.isThematicEligible)) {
      return AuditNature.THEMATIC;
    }
    return AuditNature.REGULAR;
  }

  private buildPlanningRationale(
    unit: { name: string; classification: UniverseClassification },
    weightedRiskScore: number,
    auditNature: AuditNature
  ) {
    return `${unit.name} classified as ${unit.classification} with computed risk score ${weightedRiskScore.toFixed(
      2
    )}; scheduled as a ${auditNature.toLowerCase()} audit based on frequency and risk appetite.`;
  }
}
