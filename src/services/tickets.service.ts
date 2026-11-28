import type { Ticket, TicketValidationResult, ValidateTicketPayload } from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

export const ticketsService = {
  async findByReservation(reservationId: string): Promise<Ticket[]> {
    const { data } = await httpClient.get<Ticket[]>(`/tickets/reservation/${reservationId}`);
    return data;
  },

  async findByCode(code: string): Promise<Ticket> {
    const { data } = await httpClient.get<Ticket>(`/tickets/code/${code.trim()}`);
    return data;
  },

  async validateTicket(
    code: string,
    payload?: ValidateTicketPayload,
  ): Promise<TicketValidationResult> {
    const body = payload?.showtimeId ? { showtimeId: payload.showtimeId } : {};
    const { data } = await httpClient.post<TicketValidationResult>(
      `/tickets/validate/${code.trim()}`,
      body,
    );
    return data;
  },
};
