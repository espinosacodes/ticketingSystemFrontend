import type { Seat } from './room.interface';
import type { Showtime } from './showtime.interface';
import type { User } from './user.interface';

export const SEAT_HOLD_STATUS = {
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  CONFIRMED: 'CONFIRMED',
} as const;

export type SeatHoldStatus = (typeof SEAT_HOLD_STATUS)[keyof typeof SEAT_HOLD_STATUS];

export interface SeatHold {
  id: string;
  seat: Seat;
  status: SeatHoldStatus;
  expiresAt: string;
  createdAt: string;
  user?: User;
  showtime?: Showtime;
}

export interface CreateSeatHoldPayload {
  showtimeId: string;
  seatIds: string[];
}

export const RESERVATION_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
} as const;

export type ReservationStatus = (typeof RESERVATION_STATUS)[keyof typeof RESERVATION_STATUS];

export interface Reservation {
  id: string;
  user?: User;
  showtime: Showtime;
  status: ReservationStatus;
  /** TypeORM numeric columns may serialize as string or number */
  totalPrice: number | string;
  createdAt: string;
}

export interface ConfirmReservationPayload {
  showtimeId: string;
  seatHoldIds: string[];
}

export const TICKET_STATUS = {
  VALID: 'VALID',
  USED: 'USED',
  CANCELLED: 'CANCELLED',
} as const;

export type TicketStatus = (typeof TICKET_STATUS)[keyof typeof TICKET_STATUS];

export interface Ticket {
  id: string;
  code: string;
  seat: Seat;
  status: TicketStatus;
  usedAt: string | null;
  createdAt: string;
  reservation?: Reservation;
}

export interface ValidateTicketPayload {
  showtimeId?: string;
}

export interface TicketValidationResult {
  access: 'GRANTED';
  ticketCode: string;
  usedAt: string;
  seat: {
    row: number;
    column: number;
  };
  showtime: {
    id: string;
    startTime: string;
    movie: string;
    room: string;
  };
}

export interface ShowtimeOccupancyReport {
  showtimeId: string;
  movieTitle: string;
  roomName: string;
  startTime: string;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
  heldSeats: number;
  occupiedSeats: number;
  occupancyRate: number;
  confirmedReservations: number;
  totalRevenue: number;
}
