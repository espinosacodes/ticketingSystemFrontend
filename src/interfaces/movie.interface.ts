import type { PaginationParams } from './common.interface';

export interface Movie {
  id: string;
  title: string;
  synopsis: string;
  durationMinutes: number;
  genre: string;
  rating?: string;
  createdAt: string;
}

export interface CreateMoviePayload {
  title: string;
  synopsis: string;
  durationMinutes: number;
  genre: string;
  rating?: string;
}

export type UpdateMoviePayload = Partial<CreateMoviePayload>;

export interface MovieFilterParams extends PaginationParams {
  title?: string;
  genre?: string;
}
