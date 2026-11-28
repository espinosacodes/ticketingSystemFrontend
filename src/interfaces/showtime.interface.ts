import type { Movie } from './movie.interface';
import type { Room, SeatType } from './room.interface';

export interface Showtime {
  id: string;
  movie: Movie;
  room: Room;
  startTime: string;
  /** TypeORM numeric columns may serialize as string or number depending on driver */
  price: number | string;
  createdAt: string;
}

export interface CreateShowtimePayload {
  movieId: string;
  roomId: string;
  startTime: string;
  price: number;
}

export type UpdateShowtimePayload = Partial<CreateShowtimePayload>;

export interface ShowtimeFilterParams {
  movieId?: string;
  roomId?: string;
  fromDate?: string;
  toDate?: string;
}

export const SEAT_AVAILABILITY_STATUS = {
  AVAILABLE: 'AVAILABLE',
  HELD: 'HELD',
  OCCUPIED: 'OCCUPIED',
} as const;

export type SeatAvailabilityStatus =
  (typeof SEAT_AVAILABILITY_STATUS)[keyof typeof SEAT_AVAILABILITY_STATUS];

export interface ShowtimeSeat {
  id: string;
  row: number;
  column: number;
  type: SeatType;
  status: SeatAvailabilityStatus;
  isHeldByMe?: boolean;
  holdExpiresAt?: string;
  holdId?: string;
}

export interface ShowtimeSeatMap {
  showtimeId: string;
  movieId: string;
  movieTitle: string;
  roomId: string;
  roomName: string;
  startTime: string;
  price: number;
  totalSeats: number;
  availableSeats: number;
  heldSeats: number;
  occupiedSeats: number;
  seats: ShowtimeSeat[];
}
