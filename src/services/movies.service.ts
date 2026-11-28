import type {
  CreateMoviePayload,
  Movie,
  MovieFilterParams,
  PaginatedResponse,
  UpdateMoviePayload,
} from '@/interfaces';
import { httpClient } from '@/lib/http/axios-client';

export const moviesService = {
  async findAll(params?: MovieFilterParams): Promise<PaginatedResponse<Movie>> {
    const cleanParams: MovieFilterParams = {};
    if (params?.limit !== undefined) cleanParams.limit = params.limit;
    if (params?.offset !== undefined) cleanParams.offset = params.offset;
    if (params?.title?.trim()) cleanParams.title = params.title.trim();
    if (params?.genre?.trim()) cleanParams.genre = params.genre.trim();

    const { data } = await httpClient.get<PaginatedResponse<Movie>>('/movies', {
      params: cleanParams,
    });
    return data;
  },

  async findOne(id: string): Promise<Movie> {
    const { data } = await httpClient.get<Movie>(`/movies/${id}`);
    return data;
  },

  async create(payload: CreateMoviePayload): Promise<Movie> {
    const { data } = await httpClient.post<Movie>('/movies', payload);
    return data;
  },

  async bulkCreate(payloads: CreateMoviePayload[]): Promise<Movie[]> {
    const { data } = await httpClient.post<Movie[]>('/movies/bulk', payloads);
    return data;
  },

  async update(id: string, payload: UpdateMoviePayload): Promise<Movie> {
    const { data } = await httpClient.patch<Movie>(`/movies/${id}`, payload);
    return data;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/movies/${id}`);
  },
};
