export const PERMISSIONS = {
  accountRead: 'account:read',
  accountSecurity: 'account:security',
  credentialManage: 'credential:manage',
  groupRead: 'group:read',
  groupManage: 'group:manage',
  traceRead: 'trace:read',
  diagnosticRead: 'diagnostic:read',
  usageRead: 'usage:read',
  promptApprove: 'prompt:approve',
  gatewayInvoke: 'gateway:invoke',
  userRead: 'user:read',
  userManage: 'user:manage',
  auditRead: 'audit:read',
} as const;

export function hasPermission(
  permissions: readonly string[] | null | undefined,
  permission: string,
): boolean {
  return permissions?.includes(permission) ?? false;
}
