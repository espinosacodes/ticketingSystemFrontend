import type { ConfirmReservationPayload, Reservation } from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

export const reservationsService = {
  async confirmReservation(payload: ConfirmReservationPayload): Promise<Reservation> {
    const { data } = await httpClient.post<Reservation>('/reservations/confirm', payload);
    return data;
  },

  async findAll(): Promise<Reservation[]> {
    const { data } = await httpClient.get<Reservation[]>('/reservations');
    return data;
  },

  async findOne(id: string): Promise<Reservation> {
    const { data } = await httpClient.get<Reservation>(`/reservations/${id}`);
    return data;
  },
};
