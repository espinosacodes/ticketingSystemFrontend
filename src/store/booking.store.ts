import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Reservation, SeatHold, ShowtimeSeatMap } from '@/interfaces';
import { parseApiError } from '@/lib';
import { reservationsService, seatHoldsService, showtimesService } from '@/services';

export interface ActiveHoldSummary {
  holdId: string;
  seatId: string;
  row: number;
  column: number;
  expiresAt: string;
}

interface BookingState {
  seatMap: ShowtimeSeatMap | null;
  selectedSeatIds: string[];
  activeHolds: ActiveHoldSummary[];
  lastConfirmedReservation: Reservation | null;
  isLoadingMap: boolean;
  isHolding: boolean;
  isReleasingHoldId: string | null;
  isConfirming: boolean;
  error: string | null;

  /**
   * Persisted per-user reservation IDs so customers can access their reservation
   * history (RF12) and hydrate live details via GET /reservations/:id.
   */
  savedReservationIdsByUser: Record<string, string[]>;

  fetchSeatMap: (showtimeId: string, userId?: string, silent?: boolean) => Promise<void>;
  toggleSeatSelection: (seatId: string) => void;
  clearSelection: () => void;
  holdSelectedSeats: (showtimeId: string, userId?: string) => Promise<SeatHold[]>;
  releaseHold: (holdId: string, showtimeId: string, userId?: string) => Promise<void>;
  confirmActiveHolds: (showtimeId: string, userId?: string) => Promise<Reservation>;
  recordUserReservation: (userId: string, reservationId: string) => void;
  getUserReservationIds: (userId: string) => string[];
  resetBooking: () => void;
}

function extractMyActiveHolds(seatMap: ShowtimeSeatMap): ActiveHoldSummary[] {
  const now = Date.now();
  return seatMap.seats
    .filter(
      (seat) =>
        seat.status === 'HELD' &&
        seat.isHeldByMe === true &&
        Boolean(seat.holdId) &&
        Boolean(seat.holdExpiresAt) &&
        new Date(seat.holdExpiresAt!).getTime() > now,
    )
    .map((seat) => ({
      holdId: seat.holdId!,
      seatId: seat.id,
      row: seat.row,
      column: seat.column,
      expiresAt: seat.holdExpiresAt!,
    }));
}

export const useBookingStore = create<BookingState>()(
  persist(
    (set, get) => ({
      seatMap: null,
      selectedSeatIds: [],
      activeHolds: [],
      lastConfirmedReservation: null,
      isLoadingMap: false,
      isHolding: false,
      isReleasingHoldId: null,
      isConfirming: false,
      error: null,
      savedReservationIdsByUser: {},

      fetchSeatMap: async (showtimeId, userId, silent = false) => {
        if (!silent) {
          set({ isLoadingMap: true, error: null });
        }
        try {
          const seatMap = await showtimesService.getSeatMap(showtimeId, userId);
          const serverMyHolds = extractMyActiveHolds(seatMap);

          // Drop any locally selected seats that are no longer AVAILABLE
          const availableSet = new Set(
            seatMap.seats.filter((s) => s.status === 'AVAILABLE').map((s) => s.id),
          );
          const cleanedSelection = get().selectedSeatIds.filter((id) => availableSet.has(id));

          set({
            seatMap,
            activeHolds: serverMyHolds,
            selectedSeatIds: cleanedSelection,
            isLoadingMap: false,
            error: null,
          });
        } catch (err) {
          const apiError = parseApiError(err);
          set({ isLoadingMap: false, error: apiError.message });
        }
      },

      toggleSeatSelection: (seatId) => {
        set((state) => {
          const exists = state.selectedSeatIds.includes(seatId);
          return {
            selectedSeatIds: exists
              ? state.selectedSeatIds.filter((id) => id !== seatId)
              : [...state.selectedSeatIds, seatId],
          };
        });
      },

      clearSelection: () => set({ selectedSeatIds: [] }),

      holdSelectedSeats: async (showtimeId, userId) => {
        const seatIds = get().selectedSeatIds;
        if (seatIds.length === 0) {
          throw new Error('Selecciona al menos un asiento disponible.');
        }

        set({ isHolding: true, error: null });
        try {
          const holds = await seatHoldsService.holdSeats({ showtimeId, seatIds });
          set({ selectedSeatIds: [], isHolding: false });
          await get().fetchSeatMap(showtimeId, userId, true);
          return holds;
        } catch (err) {
          const apiError = parseApiError(err);
          set({ isHolding: false, error: apiError.message });
          // Refresh seat map so taken seats immediately reflect latest state
          await get().fetchSeatMap(showtimeId, userId, true);
          throw apiError;
        }
      },

      releaseHold: async (holdId, showtimeId, userId) => {
        set({ isReleasingHoldId: holdId, error: null });
        try {
          await seatHoldsService.releaseHold(holdId);
          set({ isReleasingHoldId: null });
          await get().fetchSeatMap(showtimeId, userId, true);
        } catch (err) {
          const apiError = parseApiError(err);
          set({ isReleasingHoldId: null, error: apiError.message });
          throw apiError;
        }
      },

      confirmActiveHolds: async (showtimeId, userId) => {
        const seatHoldIds = get().activeHolds.map((h) => h.holdId);
        if (seatHoldIds.length === 0) {
          throw new Error('No tienes asientos bloqueados activos para confirmar.');
        }

        set({ isConfirming: true, error: null });
        try {
          const reservation = await reservationsService.confirmReservation({
            showtimeId,
            seatHoldIds,
          });

          if (userId) {
            get().recordUserReservation(userId, reservation.id);
          }

          set({
            lastConfirmedReservation: reservation,
            activeHolds: [],
            selectedSeatIds: [],
            isConfirming: false,
          });

          await get().fetchSeatMap(showtimeId, userId, true);
          return reservation;
        } catch (err) {
          const apiError = parseApiError(err);
          set({ isConfirming: false, error: apiError.message });
          await get().fetchSeatMap(showtimeId, userId, true);
          throw apiError;
        }
      },

      recordUserReservation: (userId, reservationId) => {
        set((state) => {
          const existing = state.savedReservationIdsByUser[userId] ?? [];
          if (existing.includes(reservationId)) return state;
          return {
            savedReservationIdsByUser: {
              ...state.savedReservationIdsByUser,
              [userId]: [reservationId, ...existing],
            },
          };
        });
      },

      getUserReservationIds: (userId) => get().savedReservationIdsByUser[userId] ?? [],

      resetBooking: () =>
        set({
          seatMap: null,
          selectedSeatIds: [],
          activeHolds: [],
          lastConfirmedReservation: null,
          isLoadingMap: false,
          isHolding: false,
          isReleasingHoldId: null,
          isConfirming: false,
          error: null,
        }),
    }),
    {
      name: 'cinereserva-booking-history',
      partialize: (state) => ({
        savedReservationIdsByUser: state.savedReservationIdsByUser,
      }),
    },
  ),
);
