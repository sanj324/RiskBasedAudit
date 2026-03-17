export function passesMakerCheckerRule(makerUserId: string, checkerUserId: string) {
  return makerUserId !== checkerUserId;
}
