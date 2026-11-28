import type {
  AccessTokenResponse,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  TwoFactorCodePayload,
  TwoFactorSetupResponse,
  TwoFactorToggleResponse,
} from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

export const authService = {
  async register(payload: RegisterPayload): Promise<AccessTokenResponse> {
    const { data } = await httpClient.post<AccessTokenResponse>('/auth/register', payload);
    return data;
  },

  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await httpClient.post<LoginResponse>('/auth/login', payload);
    return data;
  },

  async authenticateTwoFactor(
    tempToken: string,
    payload: TwoFactorCodePayload,
  ): Promise<AccessTokenResponse> {
    const { data } = await httpClient.post<AccessTokenResponse>(
      '/auth/2fa/authenticate',
      payload,
      {
        headers: {
          Authorization: `Bearer ${tempToken}`,
        },
      },
    );
    return data;
  },

  async generateTwoFactor(): Promise<TwoFactorSetupResponse> {
    const { data } = await httpClient.post<TwoFactorSetupResponse>('/auth/2fa/generate');
    return data;
  },

  async enableTwoFactor(payload: TwoFactorCodePayload): Promise<TwoFactorToggleResponse> {
    const { data } = await httpClient.post<TwoFactorToggleResponse>('/auth/2fa/enable', payload);
    return data;
  },

  async disableTwoFactor(payload: TwoFactorCodePayload): Promise<TwoFactorToggleResponse> {
    const { data } = await httpClient.post<TwoFactorToggleResponse>('/auth/2fa/disable', payload);
    return data;
  },
};
