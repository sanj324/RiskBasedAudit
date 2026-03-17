import { ObservationStatus as ObservationStatusEnum } from "@prisma/client";

import { ObservationService } from "../../modules/observations/observation.service";
import { AppError } from "../../utils/appError";

function createObservationPrisma(status: ObservationStatusEnum) {
  return {
    observation: {
      findUnique: vi.fn().mockResolvedValue({
        id: "obs-1",
        status,
        linkedBranchId: "BR001"
      }),
      update: vi.fn().mockResolvedValue({
        id: "obs-1",
        status: ObservationStatusEnum.REVIEWED,
        linkedBranchId: "BR001"
      })
    }
  } as any;
}

const context = {
  actorUserId: "reviewer-1",
  actorPermissionKeys: ["observation.review"],
  actorBranchIds: ["BR001"],
  hasAllBranchAccess: false
};

describe("ObservationService lifecycle", () => {
  it("moves a draft observation into reviewed status", async () => {
    const prisma = createObservationPrisma(ObservationStatusEnum.DRAFT);
    const service = new ObservationService(prisma);

    await service.submitReview("obs-1", { remarks: "Ready for review" }, context);

    expect(prisma.observation.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "obs-1" },
        data: expect.objectContaining({
          status: ObservationStatusEnum.REVIEWED
        })
      })
    );
  });

  it("rejects invalid lifecycle transitions", async () => {
    const prisma = createObservationPrisma(ObservationStatusEnum.DRAFT);
    const service = new ObservationService(prisma);

    await expect(service.close("obs-1", { remarks: "Closing prematurely" }, context)).rejects.toMatchObject<
      Partial<AppError>
    >({
      code: "OBSERVATION_INVALID_STATUS"
    });
  });
});
