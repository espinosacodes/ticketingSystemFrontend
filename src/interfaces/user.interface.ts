import type { PaginationParams } from './common.interface';

export interface Role {
  id: number;
  name: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  isTwoFactorEnabled: boolean;
  roles: Role[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserPayload {
  email: string;
  password: string;
  fullName: string;
  roles?: string[];
}

export interface UpdateProfilePayload {
  fullName?: string;
  email?: string;
  newPassword?: string;
  currentPassword?: string;
}

export interface AssignRolesPayload {
  roles: string[];
}

export interface UpdateUserStatusPayload {
  isActive: boolean;
}

export interface UserFilterParams extends PaginationParams {
  role?: string;
}

export interface CreateRolePayload {
  name: string;
}

export interface UpdateRolePayload {
  name?: string;
}
