import userEvent from "@testing-library/user-event";
import { screen, waitFor } from "@testing-library/react";

const mutateAsync = vi.fn();

vi.mock("@/lib/api/modules/auth", () => ({
  useLoginMutation: () => ({
    mutateAsync,
    isPending: false,
    isError: false,
    error: null
  })
}));

import { LoginPage } from "@/pages/auth/LoginPage";
import { useAuthStore } from "@/store/authStore";

import { renderWithProviders } from "../utils";

describe("LoginPage", () => {
  it("renders the enterprise sign-in screen", () => {
    renderWithProviders(<LoginPage />, { route: "/login" });

    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it("shows form validation messages for invalid input", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { route: "/login" });

    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(await screen.findByText(/username is required/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
  });

  it("stores auth state after valid submission", async () => {
    const user = userEvent.setup();
    mutateAsync.mockImplementation(async (values: { username: string }) => {
      useAuthStore.getState().setAuth({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: {
          id: "user-1",
          fullName: "Audit Manager",
          email: `${values.username}@auditnexus.bank`,
          roles: ["AUDIT_MANAGER"],
          permissions: ["mis.view"],
          branchIds: ["BR001"]
        }
      });
    });
    renderWithProviders(<LoginPage />, { route: "/login" });

    await user.type(screen.getByLabelText(/username/i), "audit.manager");
    await user.type(screen.getByLabelText(/password/i), "Password@123");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    await waitFor(() => {
      expect(useAuthStore.getState().user?.email).toBe("audit.manager@auditnexus.bank");
    });
  });
});
