import type { ReactNode } from 'react';
import type { ValidRole } from '@/interfaces';

export interface RoleGateProps {
  userRoles: string[];
  allowedRoles: ValidRole[];
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Pure declarative RBAC component (SRP).
 * Shows `children` only if `userRoles` intersects `allowedRoles`.
 */
export function RoleGate({
  userRoles,
  allowedRoles,
  children,
  fallback = null,
}: RoleGateProps) {
  const hasPermission = allowedRoles.some((role) => userRoles.includes(role));
  return hasPermission ? <>{children}</> : <>{fallback}</>;
}
