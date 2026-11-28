import type { CreateRoomPayload, Room, UpdateRoomPayload } from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

function sanitizeRoomPayload<T extends CreateRoomPayload | UpdateRoomPayload>(payload: T): T {
  const sanitized = { ...payload };
  // Backend CreateRoomDto uses @ArrayNotEmpty() on specialSeats: omit if empty
  if (sanitized.specialSeats && sanitized.specialSeats.length === 0) {
    delete sanitized.specialSeats;
  }
  return sanitized;
}

export const roomsService = {
  async findAll(): Promise<Room[]> {
    const { data } = await httpClient.get<Room[]>('/rooms');
    return data;
  },

  async findOne(id: string): Promise<Room> {
    const { data } = await httpClient.get<Room>(`/rooms/${id}`);
    return data;
  },

  async create(payload: CreateRoomPayload): Promise<Room> {
    const { data } = await httpClient.post<Room>('/rooms', sanitizeRoomPayload(payload));
    return data;
  },

  async update(id: string, payload: UpdateRoomPayload): Promise<Room> {
    const { data } = await httpClient.patch<Room>(`/rooms/${id}`, sanitizeRoomPayload(payload));
    return data;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/rooms/${id}`);
  },
};
