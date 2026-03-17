import { login } from "../api/login";

export function useLogin() {
  return { mutate: login };
}
