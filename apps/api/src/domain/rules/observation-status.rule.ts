export function canCloseObservation(status: string) {
  return ["approved", "reviewed"].includes(status);
}
