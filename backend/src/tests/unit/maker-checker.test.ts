import { AppError } from "../../utils/appError";
import { assertMakerCheckerSeparation } from "../../modules/access-control/utils/access-control";

describe("maker-checker separation", () => {
  it("blocks makers from approving their own requests", () => {
    expect(() => assertMakerCheckerSeparation("user-1", "user-1")).toThrow(AppError);
    expect(() => assertMakerCheckerSeparation("user-1", "user-1")).toThrow(
      "Maker cannot approve or authorize their own request"
    );
  });

  it("allows a different checker to proceed", () => {
    expect(() => assertMakerCheckerSeparation("checker-1", "maker-1")).not.toThrow();
  });
});
