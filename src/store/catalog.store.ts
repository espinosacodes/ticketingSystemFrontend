import { create } from 'zustand';
import type {
  Movie,
  MovieFilterParams,
  Room,
  Showtime,
  ShowtimeFilterParams,
} from '@/interfaces';
import { parseApiError } from '@/lib';
import { moviesService, roomsService, showtimesService } from '@/services';

interface CatalogState {
  movies: Movie[];
  moviesTotal: number;
  moviesLimit: number;
  moviesOffset: number;
  isLoadingMovies: boolean;
  moviesError: string | null;

  rooms: Room[];
  isLoadingRooms: boolean;
  roomsError: string | null;

  showtimes: Showtime[];
  isLoadingShowtimes: boolean;
  showtimesError: string | null;

  fetchMovies: (params?: MovieFilterParams) => Promise<void>;
  fetchRooms: () => Promise<void>;
  fetchShowtimes: (filters?: ShowtimeFilterParams) => Promise<void>;
}

export const useCatalogStore = create<CatalogState>((set) => ({
  movies: [],
  moviesTotal: 0,
  moviesLimit: 9,
  moviesOffset: 0,
  isLoadingMovies: false,
  moviesError: null,

  rooms: [],
  isLoadingRooms: false,
  roomsError: null,

  showtimes: [],
  isLoadingShowtimes: false,
  showtimesError: null,

  fetchMovies: async (params) => {
    set({ isLoadingMovies: true, moviesError: null });
    try {
      const res = await moviesService.findAll(params);
      set({
        movies: res.data,
        moviesTotal: res.total,
        moviesLimit: res.limit,
        moviesOffset: res.offset,
        isLoadingMovies: false,
      });
    } catch (err) {
      const apiError = parseApiError(err);
      set({ isLoadingMovies: false, moviesError: apiError.message });
    }
  },

  fetchRooms: async () => {
    set({ isLoadingRooms: true, roomsError: null });
    try {
      const rooms = await roomsService.findAll();
      set({ rooms, isLoadingRooms: false });
    } catch (err) {
      const apiError = parseApiError(err);
      set({ isLoadingRooms: false, roomsError: apiError.message });
    }
  },

  fetchShowtimes: async (filters) => {
    set({ isLoadingShowtimes: true, showtimesError: null });
    try {
      const showtimes = await showtimesService.findAll(filters);
      set({ showtimes, isLoadingShowtimes: false });
    } catch (err) {
      const apiError = parseApiError(err);
      set({ isLoadingShowtimes: false, showtimesError: apiError.message });
    }
  },
}));
