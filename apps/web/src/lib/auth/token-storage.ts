import { authStore } from "./auth-store";

export function setTokens(accessToken: string, refreshToken: string) {
  authStore.accessToken = accessToken;
  authStore.refreshToken = refreshToken;
}
