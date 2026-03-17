import { authStore } from "./auth-store";

export function isAuthenticated() {
  return Boolean(authStore.accessToken);
}
