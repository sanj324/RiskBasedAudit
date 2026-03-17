import { screen } from "@testing-library/react";

import { UnauthorizedPage } from "@/pages/system/UnauthorizedPage";

import { renderWithProviders } from "../utils";

describe("UnauthorizedPage", () => {
  it("renders the access restriction guidance", () => {
    renderWithProviders(<UnauthorizedPage />);

    expect(screen.getByRole("heading", { name: /you do not have permission/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /go to dashboard/i })).toHaveAttribute("href", "/dashboard");
  });
});
