import type {
  AssignRolesPayload,
  CreateUserPayload,
  PaginatedResponse,
  UpdateProfilePayload,
  UpdateUserStatusPayload,
  User,
  UserFilterParams,
} from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

export const usersService = {
  async getMe(): Promise<User> {
    const { data } = await httpClient.get<User>('/users/me');
    return data;
  },

  async updateMe(payload: UpdateProfilePayload): Promise<User> {
    const { data } = await httpClient.patch<User>('/users/me', payload);
    return data;
  },

  async findAll(params?: UserFilterParams): Promise<PaginatedResponse<User>> {
    const { data } = await httpClient.get<PaginatedResponse<User>>('/users', { params });
    return data;
  },

  async findOne(id: string): Promise<User> {
    const { data } = await httpClient.get<User>(`/users/${id}`);
    return data;
  },

  async create(payload: CreateUserPayload): Promise<User> {
    const { data } = await httpClient.post<User>('/users', payload);
    return data;
  },

  async assignRoles(id: string, payload: AssignRolesPayload): Promise<User> {
    const { data } = await httpClient.patch<User>(`/users/${id}/roles`, payload);
    return data;
  },

  async setStatus(id: string, payload: UpdateUserStatusPayload): Promise<User> {
    const { data } = await httpClient.patch<User>(`/users/${id}/status`, payload);
    return data;
  },
};
