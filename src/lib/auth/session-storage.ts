export const AUTH_TOKEN_COOKIE = 'cinereserva_token';
export const AUTH_ROLES_COOKIE = 'cinereserva_roles';

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 2; // Matches backend JWT_EXPIRES_IN=2h

interface DecodedJwtPayload {
  sub?: string;
  email?: string;
  roles?: string[];
  scope?: string;
  exp?: number;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

export function setSessionCookies(accessToken: string, roles: string[]): void {
  if (!isBrowser()) return;

  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  const serializedRoles = encodeURIComponent(roles.join(','));

  document.cookie = `${AUTH_TOKEN_COOKIE}=${encodeURIComponent(accessToken)}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
  document.cookie = `${AUTH_ROLES_COOKIE}=${serializedRoles}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
}

export function clearSessionCookies(): void {
  if (!isBrowser()) return;

  document.cookie = `${AUTH_TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.cookie = `${AUTH_ROLES_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function getCookieValue(name: string): string | null {
  if (!isBrowser()) return null;

  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

export function getStoredAccessToken(): string | null {
  return getCookieValue(AUTH_TOKEN_COOKIE);
}

export function decodeJwtPayload(token: string): DecodedJwtPayload | null {
  try {
    const segments = token.split('.');
    const payloadSegment = segments[1];
    if (!payloadSegment) return null;

    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');

    const decoded =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf-8');

    return JSON.parse(decoded) as DecodedJwtPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 <= Date.now();
}
