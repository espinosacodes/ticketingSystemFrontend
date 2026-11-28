import type {
  CreateRolePayload,
  PaginationParams,
  Role,
  UpdateRolePayload,
} from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

export const rolesService = {
  async findAll(params?: PaginationParams): Promise<Role[]> {
    const { data } = await httpClient.get<Role[]>('/roles', { params });
    return data;
  },

  async findOne(id: number): Promise<Role> {
    const { data } = await httpClient.get<Role>(`/roles/${id}`);
    return data;
  },

  async create(payload: CreateRolePayload): Promise<Role> {
    const { data } = await httpClient.post<Role>('/roles', payload);
    return data;
  },

  async bulkCreate(payloads: CreateRolePayload[]): Promise<Role[]> {
    const { data } = await httpClient.post<Role[]>('/roles/bulk', payloads);
    return data;
  },

  async update(id: number, payload: UpdateRolePayload): Promise<Role> {
    const { data } = await httpClient.patch<Role>(`/roles/${id}`, payload);
    return data;
  },

  async remove(id: number): Promise<void> {
    await httpClient.delete(`/roles/${id}`);
  },
};
