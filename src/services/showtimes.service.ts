import type {
  CreateShowtimePayload,
  Showtime,
  ShowtimeFilterParams,
  ShowtimeSeatMap,
  UpdateShowtimePayload,
} from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

export const showtimesService = {
  async findAll(filters?: ShowtimeFilterParams): Promise<Showtime[]> {
    const cleanFilters: ShowtimeFilterParams = {};
    if (filters?.movieId) cleanFilters.movieId = filters.movieId;
    if (filters?.roomId) cleanFilters.roomId = filters.roomId;
    if (filters?.fromDate) cleanFilters.fromDate = filters.fromDate;
    if (filters?.toDate) cleanFilters.toDate = filters.toDate;

    const { data } = await httpClient.get<Showtime[]>('/showtimes', { params: cleanFilters });
    return data;
  },

  async findOne(id: string): Promise<Showtime> {
    const { data } = await httpClient.get<Showtime>(`/showtimes/${id}`);
    return data;
  },

  async getSeatMap(id: string, userId?: string): Promise<ShowtimeSeatMap> {
    const { data } = await httpClient.get<ShowtimeSeatMap>(`/showtimes/${id}/seats`, {
      params: userId ? { userId } : undefined,
    });
    return data;
  },

  async create(payload: CreateShowtimePayload): Promise<Showtime> {
    const { data } = await httpClient.post<Showtime>('/showtimes', payload);
    return data;
  },

  async update(id: string, payload: UpdateShowtimePayload): Promise<Showtime> {
    const { data } = await httpClient.patch<Showtime>(`/showtimes/${id}`, payload);
    return data;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/showtimes/${id}`);
  },
};
