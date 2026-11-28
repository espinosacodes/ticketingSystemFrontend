import { create } from 'zustand';
import {
  isTwoFactorRequired,
  type LoginPayload,
  type RegisterPayload,
  type User,
  type ValidRole,
} from '@/interfaces';
import {
  clearSessionCookies,
  getStoredAccessToken,
  isTokenExpired,
  parseApiError,
  setSessionCookies,
} from '@/lib';
import { authService, usersService } from '@/services';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  tempToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;

  initialize: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<{ requiresTwoFactor: boolean }>;
  verifyTwoFactor: (code: string) => Promise<void>;
  cancelTwoFactor: () => void;
  register: (payload: RegisterPayload) => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  setUser: (user: User) => void;
  logout: () => void;
  clearError: () => void;

  getRoleNames: () => string[];
  hasRole: (role: ValidRole) => boolean;
  hasAnyRole: (roles: ValidRole[]) => boolean;
}

function extractRoleNames(user: User | null): string[] {
  return (user?.roles ?? []).map((r) => r.name);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  tempToken: null,
  isAuthenticated: false,
  isInitialized: false,
  isLoading: false,
  error: null,

  initialize: async () => {
    if (get().isInitialized) return;

    const token = getStoredAccessToken();
    if (!token || isTokenExpired(token)) {
      clearSessionCookies();
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isInitialized: true,
      });
      return;
    }

    set({ isLoading: true, accessToken: token });
    try {
      const user = await usersService.getMe();
      setSessionCookies(token, extractRoleNames(user));
      set({
        user,
        accessToken: token,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
        error: null,
      });
    } catch {
      clearSessionCookies();
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isInitialized: true,
        isLoading: false,
      });
    }
  },

  login: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login(payload);

      if (isTwoFactorRequired(response)) {
        set({
          tempToken: response.tempToken,
          isLoading: false,
          error: null,
        });
        return { requiresTwoFactor: true };
      }

      setSessionCookies(response.accessToken, extractRoleNames(response.user));
      set({
        user: response.user,
        accessToken: response.accessToken,
        tempToken: null,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
        error: null,
      });
      return { requiresTwoFactor: false };
    } catch (err) {
      const apiError = parseApiError(err);
      set({ isLoading: false, error: apiError.message });
      throw apiError;
    }
  },

  verifyTwoFactor: async (code) => {
    const tempToken = get().tempToken;
    if (!tempToken) {
      const err = new Error('La sesión temporal de 2FA ha expirado. Inicia sesión nuevamente.');
      set({ error: err.message });
      throw err;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await authService.authenticateTwoFactor(tempToken, { code });
      setSessionCookies(response.accessToken, extractRoleNames(response.user));
      set({
        user: response.user,
        accessToken: response.accessToken,
        tempToken: null,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      const apiError = parseApiError(err);
      set({ isLoading: false, error: apiError.message });
      throw apiError;
    }
  },

  cancelTwoFactor: () => {
    set({ tempToken: null, error: null });
  },

  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.register(payload);
      setSessionCookies(response.accessToken, extractRoleNames(response.user));
      set({
        user: response.user,
        accessToken: response.accessToken,
        tempToken: null,
        isAuthenticated: true,
        isInitialized: true,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      const apiError = parseApiError(err);
      set({ isLoading: false, error: apiError.message });
      throw apiError;
    }
  },

  refreshProfile: async () => {
    const token = get().accessToken ?? getStoredAccessToken();
    if (!token) return null;

    try {
      const user = await usersService.getMe();
      setSessionCookies(token, extractRoleNames(user));
      set({ user, accessToken: token, isAuthenticated: true });
      return user;
    } catch {
      return null;
    }
  },

  setUser: (user) => {
    const token = get().accessToken ?? getStoredAccessToken();
    if (token) {
      setSessionCookies(token, extractRoleNames(user));
    }
    set({ user });
  },

  logout: () => {
    clearSessionCookies();
    set({
      user: null,
      accessToken: null,
      tempToken: null,
      isAuthenticated: false,
      isInitialized: true,
      isLoading: false,
      error: null,
    });
  },

  clearError: () => set({ error: null }),

  getRoleNames: () => extractRoleNames(get().user),
  hasRole: (role) => extractRoleNames(get().user).includes(role),
  hasAnyRole: (roles) => {
    const current = extractRoleNames(get().user);
    return roles.some((role) => current.includes(role));
  },
}));
