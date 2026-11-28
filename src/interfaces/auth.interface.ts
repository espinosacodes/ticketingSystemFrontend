import type { User } from './user.interface';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
}

export interface TwoFactorCodePayload {
  code: string;
}

export interface AccessTokenResponse {
  accessToken: string;
  user: User;
}

export interface TwoFactorRequiredResponse {
  requiresTwoFactor: true;
  tempToken: string;
}

export type LoginResponse = AccessTokenResponse | TwoFactorRequiredResponse;

export interface TwoFactorSetupResponse {
  secret: string;
  otpauthUrl: string;
  qrCodeDataUrl: string;
}

export interface TwoFactorToggleResponse {
  isTwoFactorEnabled: boolean;
}

export function isTwoFactorRequired(response: LoginResponse): response is TwoFactorRequiredResponse {
  return 'requiresTwoFactor' in response && response.requiresTwoFactor === true;
}
