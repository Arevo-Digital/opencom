export const PERMISSIONS = {
  ADMINISTRATOR: "ADMINISTRATOR",
  MANAGE_SERVER: "MANAGE_SERVER",
  MANAGE_CHANNELS: "MANAGE_CHANNELS",
  MANAGE_ROLES: "MANAGE_ROLES",
  MANAGE_MEMBERS: "MANAGE_MEMBERS",
  KICK_MEMBERS: "KICK_MEMBERS",
  BAN_MEMBERS: "BAN_MEMBERS",
  SEND_MESSAGES: "SEND_MESSAGES",
  READ_MESSAGES: "READ_MESSAGES",
  MANAGE_MESSAGES: "MANAGE_MESSAGES",
  VIEW_CHANNELS: "VIEW_CHANNELS",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const DEFAULT_MEMBER_PERMISSIONS: Permission[] = [
  PERMISSIONS.SEND_MESSAGES,
  PERMISSIONS.READ_MESSAGES,
  PERMISSIONS.VIEW_CHANNELS,
];

export const hasPermission = (
  userPermissions: string[],
  required: Permission
): boolean => {
  if (userPermissions.includes(PERMISSIONS.ADMINISTRATOR)) return true;
  return userPermissions.includes(required);
};

export const resolvePermissions = (
  rolePermissions: string[][],
  channelOverrides?: { roleId: string; allow: string[]; deny: string[] }[],
  userRoleIds?: string[]
): string[] => {
  const merged = new Set<string>();

  for (const perms of rolePermissions) {
    for (const p of perms) {
      merged.add(p);
    }
  }

  if (merged.has(PERMISSIONS.ADMINISTRATOR)) {
    return ALL_PERMISSIONS;
  }

  if (channelOverrides && userRoleIds) {
    const denied = new Set<string>();
    const allowed = new Set<string>();

    for (const override of channelOverrides) {
      if (userRoleIds.includes(override.roleId)) {
        for (const p of override.deny) denied.add(p);
        for (const p of override.allow) allowed.add(p);
      }
    }

    for (const p of denied) merged.delete(p);
    for (const p of allowed) merged.add(p);
  }

  return Array.from(merged);
};
