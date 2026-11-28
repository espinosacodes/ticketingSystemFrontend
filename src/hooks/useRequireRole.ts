'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { ValidRole } from '@/interfaces';
import { useAuthStore } from '@/store';

export interface UseRequireRoleResult {
  isReady: boolean;
  isAuthorized: boolean;
}

/**
 * Client-side defense-in-depth RBAC guard complementing `src/proxy.ts`.
 * Ensures pages validate live roles fetched from `/users/me`.
 */
export function useRequireRole(allowedRoles?: ValidRole[]): UseRequireRoleResult {
  const router = useRouter();
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const userRoles = (user?.roles ?? []).map((r) => r.name);
  const hasRequiredRole =
    !allowedRoles || allowedRoles.length === 0
      ? isAuthenticated
      : allowedRoles.some((role) => userRoles.includes(role));

  useEffect(() => {
    if (!isInitialized) return;

    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    if (allowedRoles && allowedRoles.length > 0 && !hasRequiredRole) {
      router.replace('/unauthorized');
    }
  }, [isInitialized, isAuthenticated, allowedRoles, hasRequiredRole, router]);

  return {
    isReady: isInitialized,
    isAuthorized: isInitialized && isAuthenticated && hasRequiredRole,
  };
}
