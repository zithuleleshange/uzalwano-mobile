import { jwtDecode } from 'jwt-decode';

export type Permission =
  | 'family:read'
  | 'family:create-own'
  | 'family:update-own'
  | 'members:manage'
  | 'events:manage'
  | 'users:manage';

interface KeycloakTokenClaims {
  name?: string;
  email?: string;
  preferred_username?: string;
  realm_access?: {
    roles?: string[];
  };
  resource_access?: Record<string, {
    roles?: string[];
  }>;
}

const rolePermissions: Record<string, Permission[]> = {
  viewer: ['family:read'],
  owner: ['family:read', 'family:create-own', 'family:update-own'],
  editor: ['family:read', 'members:manage', 'events:manage'],
  admin: [
    'family:read',
    'family:create-own',
    'family:update-own',
    'members:manage',
    'events:manage',
    'users:manage',
  ],
};

function decodeClaims(token?: string): KeycloakTokenClaims {
  if (!token) return {};

  try {
    return jwtDecode<KeycloakTokenClaims>(token);
  } catch {
    return {};
  }
}

export function getRoles(accessToken?: string): string[] {
  const claims = decodeClaims(accessToken);
  const roles = [
    ...(claims.realm_access?.roles ?? []),
    ...Object.values(claims.resource_access ?? {}).flatMap(resource => resource.roles ?? []),
  ];

  return [...new Set(roles.map(role => role.toLowerCase()))];
}

export function getUserDetails(idToken?: string, accessToken?: string) {
  const idClaims = decodeClaims(idToken);
  const accessClaims = decodeClaims(accessToken);
  const displayName = idClaims.name
    ?? idClaims.preferred_username
    ?? accessClaims.name
    ?? accessClaims.preferred_username;
  const email = idClaims.email ?? accessClaims.email;

  return {
    ...(displayName ? { displayName } : {}),
    ...(email ? { email } : {}),
  };
}

export function hasPermission(roles: string[], permission: Permission): boolean {
  return roles.some(role => rolePermissions[role]?.includes(permission) ?? false);
}
