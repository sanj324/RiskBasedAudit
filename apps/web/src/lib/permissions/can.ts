export function can(permissionKey: string, grantedKeys: string[]) {
  return grantedKeys.includes(permissionKey);
}
