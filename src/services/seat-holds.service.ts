import type { CreateSeatHoldPayload, SeatHold } from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

export const seatHoldsService = {
  async holdSeats(payload: CreateSeatHoldPayload): Promise<SeatHold[]> {
    const { data } = await httpClient.post<SeatHold[]>('/seat-holds', payload);
    return data;
  },

  async releaseHold(holdId: string): Promise<void> {
    await httpClient.delete(`/seat-holds/${holdId}`);
  },

  async findAll(): Promise<SeatHold[]> {
    const { data } = await httpClient.get<SeatHold[]>('/seat-holds');
    return data;
  },
};
