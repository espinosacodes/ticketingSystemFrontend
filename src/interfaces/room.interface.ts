export const SEAT_TYPES = {
  NORMAL: 'NORMAL',
  VIP: 'VIP',
} as const;

export type SeatType = (typeof SEAT_TYPES)[keyof typeof SEAT_TYPES];

export interface Seat {
  id: string;
  row: number;
  column: number;
  type: SeatType;
}

export interface Room {
  id: string;
  name: string;
  rows: number;
  columns: number;
  capacity: number;
  seats?: Seat[];
}

export interface SeatLayoutInput {
  row: number;
  column: number;
  type?: SeatType;
}

/**
 * Note: Backend `CreateRoomDto` validates `specialSeats` with `@ArrayNotEmpty()`.
 * Always omit `specialSeats` (leave undefined) when a room has no VIP seats.
 */
export interface CreateRoomPayload {
  name: string;
  rows: number;
  columns: number;
  specialSeats?: SeatLayoutInput[];
}

export type UpdateRoomPayload = Partial<CreateRoomPayload>;
