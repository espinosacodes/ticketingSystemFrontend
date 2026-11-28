import { NextRequest, NextResponse } from 'next/server';
import {
  AUTH_ROLES_COOKIE,
  AUTH_TOKEN_COOKIE,
  isTokenExpired,
} from '@/lib/auth/session-storage';

const AUTH_ROUTES = ['/login', '/register'];
const PROTECTED_PREFIXES = ['/profile', '/my-reservations', '/reservations', '/counter', '/admin'];

function parseRolesCookie(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    return decodeURIComponent(raw)
      .split(',')
      .map((r) => r.trim().toLowerCase())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rawToken = request.cookies.get(AUTH_TOKEN_COOKIE)?.value;
  const hasValidToken = Boolean(rawToken && !isTokenExpired(rawToken));
  const roles = hasValidToken
    ? parseRolesCookie(request.cookies.get(AUTH_ROLES_COOKIE)?.value)
    : [];

  // Redirect unauthenticated or expired-token users away from protected routes
  if (isProtectedPath(pathname) && !hasValidToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect already-authenticated users away from login/register
  if (AUTH_ROUTES.includes(pathname) && hasValidToken) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Role-based route guards
  if ((pathname === '/admin' || pathname.startsWith('/admin/')) && !roles.includes('admin')) {
    return NextResponse.redirect(new URL('/unauthorized', request.url));
  }

  if (
    (pathname === '/counter' || pathname.startsWith('/counter/')) &&
    !roles.includes('counter') &&
    !roles.includes('admin')
  ) {
    return NextResponse.redirect(new URL('/unauthorized', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/login',
    '/register',
    '/profile/:path*',
    '/my-reservations/:path*',
    '/reservations/:path*',
    '/counter/:path*',
    '/admin/:path*',
  ],
};
