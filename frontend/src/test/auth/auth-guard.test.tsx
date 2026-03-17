import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";

import { AuthGuard, useAuthStore } from "@/store/authStore";

import { renderWithProviders } from "../utils";

describe("AuthGuard", () => {
  it("redirects unauthenticated users to login", () => {
    renderWithProviders(
      <Routes>
        <Route
          path="/protected"
          element={
            <AuthGuard>
              <div>Protected content</div>
            </AuthGuard>
          }
        />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>,
      { route: "/protected" }
    );

    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("renders children for authenticated users", () => {
    useAuthStore.getState().setAuth({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user: {
        id: "user-1",
        fullName: "Audit Manager",
        email: "audit.manager@bank.local",
        roles: ["AUDIT_MANAGER"],
        permissions: ["dashboard.view"],
        branchIds: ["BR001"]
      }
    });

    renderWithProviders(
      <Routes>
        <Route
          path="/protected"
          element={
            <AuthGuard>
              <div>Protected content</div>
            </AuthGuard>
          }
        />
      </Routes>,
      { route: "/protected" }
    );

    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });
});
