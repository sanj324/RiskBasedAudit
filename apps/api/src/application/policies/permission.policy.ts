export function hasPermission(permissionKey: string, grantedKeys: string[]) {
  return grantedKeys.includes(permissionKey);
}
