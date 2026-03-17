import { CapaStatus as CapaStatusEnum } from "@prisma/client";

import { CapaService } from "../../modules/capa/capa.service";
import { AppError } from "../../utils/appError";

function createCapaPrisma(overrides: Record<string, unknown> = {}) {
  return {
    capa: {
      findUnique: vi.fn().mockResolvedValue({
        id: "capa-1",
        status: CapaStatusEnum.VALIDATED,
        linkedBranchId: "BR001",
        observationId: "obs-1",
        auditValidatedAt: null,
        auditValidatedByUserId: null,
        completionPercent: 100,
        targetDate: new Date("2026-03-31"),
        linkedBranch: {
          branchName: "Mumbai Main Branch"
        },
        actionOwner: {
          fullName: "Branch Operations Manager"
        },
        observation: {
          repeatFindingFlag: false,
          severity: "HIGH"
        },
        ...overrides
      })
    }
  } as any;
}

const context = {
  actorUserId: "reviewer-1",
  actorPermissionKeys: ["capa.close"],
  actorBranchIds: ["BR001"],
  hasAllBranchAccess: false
};

describe("CapaService closure rules", () => {
  it("blocks closure when audit validation is missing", async () => {
    const prisma = createCapaPrisma();
    const service = new CapaService(prisma);

    await expect(service.close("capa-1", { remarks: "Close request" }, context)).rejects.toMatchObject<
      Partial<AppError>
    >({
      code: "CAPA_VALIDATION_REQUIRED"
    });
  });

  it("allows closure only from validated state with audit validation present", async () => {
    const prisma = createCapaPrisma({
      auditValidatedAt: new Date("2026-03-01T10:00:00.000Z"),
      auditValidatedByUserId: "validator-1"
    });
    prisma.$transaction = vi.fn(async (callback: (tx: any) => Promise<unknown>) =>
      callback({
        capa: {
          update: vi.fn().mockResolvedValue({
            id: "capa-1",
            status: CapaStatusEnum.CLOSED,
            linkedBranchId: "BR001",
            observationId: "obs-1",
            auditValidatedAt: new Date("2026-03-01T10:00:00.000Z"),
            auditValidatedByUserId: "validator-1",
            targetDate: new Date("2026-03-31"),
            linkedBranch: {
              branchName: "Mumbai Main Branch"
            },
            actionOwner: {
              fullName: "Branch Operations Manager"
            },
            observation: {
              repeatFindingFlag: false,
              severity: "HIGH"
            }
          })
        },
        observation: {
          update: vi.fn().mockResolvedValue({})
        }
      })
    );
    const service = new CapaService(prisma);

    const result = await service.close("capa-1", { remarks: "Validated and closed" }, context);

    expect(result.status).toBe(CapaStatusEnum.CLOSED);
    expect(prisma.$transaction).toHaveBeenCalled();
  });
});
