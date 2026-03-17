import type { FrequencyModel } from "@prisma/client";

import type { RiskAssessmentDto } from "./audit-planning.validation";

const RISK_WEIGHTS = {
  branchSizeScore: 0.1,
  businessVolumeScore: 0.16,
  fraudHistoryScore: 0.14,
  npaTrendScore: 0.12,
  previousAuditSeverityScore: 0.14,
  cyberIncidentScore: 0.1,
  concurrentIrregularityScore: 0.1,
  staffShortageScore: 0.07,
  cashOperationRiskScore: 0.07
} as const;

export class RiskScoreService {
  calculateWeightedRiskScore(payload: RiskAssessmentDto) {
    const weightedRiskScore =
      payload.branchSizeScore * RISK_WEIGHTS.branchSizeScore * 10 +
      payload.businessVolumeScore * RISK_WEIGHTS.businessVolumeScore * 10 +
      payload.fraudHistoryScore * RISK_WEIGHTS.fraudHistoryScore * 10 +
      payload.npaTrendScore * RISK_WEIGHTS.npaTrendScore * 10 +
      payload.previousAuditSeverityScore * RISK_WEIGHTS.previousAuditSeverityScore * 10 +
      payload.cyberIncidentScore * RISK_WEIGHTS.cyberIncidentScore * 10 +
      payload.concurrentIrregularityScore * RISK_WEIGHTS.concurrentIrregularityScore * 10 +
      payload.staffShortageScore * RISK_WEIGHTS.staffShortageScore * 10 +
      payload.cashOperationRiskScore * RISK_WEIGHTS.cashOperationRiskScore * 10;

    return Number(weightedRiskScore.toFixed(2));
  }

  deriveRecommendedFrequency(weightedRiskScore: number): FrequencyModel {
    if (weightedRiskScore >= 80) {
      return "QUARTERLY";
    }
    if (weightedRiskScore >= 65) {
      return "HALF_YEARLY";
    }
    if (weightedRiskScore >= 40) {
      return "ANNUAL";
    }
    return "BIENNIAL";
  }

  deriveRiskBand(weightedRiskScore: number) {
    if (weightedRiskScore >= 80) {
      return "CRITICAL";
    }
    if (weightedRiskScore >= 65) {
      return "HIGH";
    }
    if (weightedRiskScore >= 40) {
      return "MEDIUM";
    }
    return "LOW";
  }
}
