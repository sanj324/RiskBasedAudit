import type { AuditTrailEvent } from "../middleware/auditTrailMiddleware";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string | null;
        roles: string[];
        permissions: string[];
        branchIds: string[];
      };
      accessControl?: {
        branchFilter?: Record<string, unknown>;
        requestedBranchId?: string | null;
        hasAllBranchAccess?: boolean;
      };
      context?: {
        correlationId: string;
        requestStartedAt: Date;
        auditTrail: AuditTrailEvent[];
      };
      addAuditEvent?: (event: Omit<AuditTrailEvent, "timestamp">) => void;
    }
  }
}

export {};
