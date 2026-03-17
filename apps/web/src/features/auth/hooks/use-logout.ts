import { logout } from "../api/logout";

export function useLogout() {
  return { mutate: logout };
}
