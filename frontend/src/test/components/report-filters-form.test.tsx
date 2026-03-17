import userEvent from "@testing-library/user-event";
import { screen } from "@testing-library/react";

import { ReportFiltersForm } from "@/components/reports/ReportFiltersForm";

import { renderWithProviders } from "../utils";

describe("ReportFiltersForm", () => {
  it("applies current filter values", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderWithProviders(<ReportFiltersForm value={{}} onChange={onChange} />);

    await user.type(screen.getByPlaceholderText(/branch id/i), "BR001");
    await user.type(screen.getByPlaceholderText(/severity/i), "High");
    await user.click(screen.getByRole("button", { name: /apply parameters/i }));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        branchId: "BR001",
        severity: "High"
      })
    );
  });

  it("resets filters to an empty state", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderWithProviders(<ReportFiltersForm value={{ branchId: "BR001", status: "Open" }} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /reset/i }));

    expect(onChange).toHaveBeenCalledWith({});
  });
});
