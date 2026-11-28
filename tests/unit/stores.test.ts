import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore, useBookingStore, useUiStore } from '@/store';
import { authService, reservationsService, seatHoldsService, showtimesService } from '@/services';
import type { ShowtimeSeatMap, User } from '@/interfaces';

vi.mock('@/services', () => ({
  authService: {
    login: vi.fn(),
    authenticateTwoFactor: vi.fn(),
    register: vi.fn(),
  },
  usersService: {
    getMe: vi.fn(),
  },
  showtimesService: {
    getSeatMap: vi.fn(),
  },
  seatHoldsService: {
    holdSeats: vi.fn(),
    releaseHold: vi.fn(),
  },
  reservationsService: {
    confirmReservation: vi.fn(),
  },
}));

const MOCK_USER: User = {
  id: 'u-1',
  email: 'customer@cinereserva.com',
  fullName: 'Customer Demo',
  isActive: true,
  isTwoFactorEnabled: false,
  roles: [{ id: 3, name: 'customer' }],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Zustand Stores', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().logout();
    useBookingStore.getState().resetBooking();
    useUiStore.getState().clearToasts();
  });

  it('handles standard login, RBAC checks and logout in useAuthStore', async () => {
    vi.mocked(authService.login).mockResolvedValueOnce({
      accessToken: 'jwt-token',
      user: MOCK_USER,
    });

    const result = await useAuthStore.getState().login({
      email: 'customer@cinereserva.com',
      password: 'Customer123',
    });

    expect(result.requiresTwoFactor).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().hasRole('customer')).toBe(true);
    expect(useAuthStore.getState().hasRole('admin')).toBe(false);

    useAuthStore.getState().logout();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('handles two-factor login transition in useAuthStore', async () => {
    vi.mocked(authService.login).mockResolvedValueOnce({
      requiresTwoFactor: true,
      tempToken: 'temp-2fa-jwt',
    });
    vi.mocked(authService.authenticateTwoFactor).mockResolvedValueOnce({
      accessToken: 'final-jwt',
      user: { ...MOCK_USER, isTwoFactorEnabled: true },
    });

    const step1 = await useAuthStore.getState().login({
      email: 'customer@cinereserva.com',
      password: 'Customer123',
    });
    expect(step1.requiresTwoFactor).toBe(true);
    expect(useAuthStore.getState().tempToken).toBe('temp-2fa-jwt');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);

    await useAuthStore.getState().verifyTwoFactor('123456');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().tempToken).toBeNull();
  });

  it('manages seat selection, holds and reservation recording in useBookingStore', async () => {
    const futureExpiry = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    const mockMap: ShowtimeSeatMap = {
      showtimeId: 'st-1',
      movieId: 'm-1',
      movieTitle: 'Inception',
      roomId: 'r-1',
      roomName: 'Sala 1',
      startTime: new Date(Date.now() + 3600_000).toISOString(),
      price: 15000,
      totalSeats: 1,
      availableSeats: 0,
      heldSeats: 1,
      occupiedSeats: 0,
      seats: [
        {
          id: 'seat-1',
          row: 1,
          column: 1,
          type: 'NORMAL',
          status: 'HELD',
          isHeldByMe: true,
          holdId: 'hold-1',
          holdExpiresAt: futureExpiry,
        },
      ],
    };

    useBookingStore.getState().toggleSeatSelection('seat-1');
    expect(useBookingStore.getState().selectedSeatIds).toEqual(['seat-1']);

    vi.mocked(seatHoldsService.holdSeats).mockResolvedValueOnce([]);
    vi.mocked(showtimesService.getSeatMap).mockResolvedValue(mockMap);

    await useBookingStore.getState().holdSelectedSeats('st-1', 'u-1');
    expect(useBookingStore.getState().activeHolds).toHaveLength(1);

    vi.mocked(reservationsService.confirmReservation).mockResolvedValueOnce({
      id: 'res-123',
      status: 'CONFIRMED',
      totalPrice: 15000,
      createdAt: new Date().toISOString(),
      showtime: {
        id: 'st-1',
        startTime: mockMap.startTime,
        price: 15000,
        createdAt: new Date().toISOString(),
        movie: {
          id: 'm-1',
          title: 'Inception',
          synopsis: '',
          durationMinutes: 148,
          genre: 'Sci-Fi',
          createdAt: new Date().toISOString(),
        },
        room: { id: 'r-1', name: 'Sala 1', rows: 1, columns: 1, capacity: 1 },
      },
    });

    const reservation = await useBookingStore.getState().confirmActiveHolds('st-1', 'u-1');
    expect(reservation.id).toBe('res-123');
    expect(useBookingStore.getState().getUserReservationIds('u-1')).toContain('res-123');
  });

  it('adds and dismisses toast notifications in useUiStore', () => {
    const id = useUiStore.getState().success('Operación exitosa');
    expect(useUiStore.getState().toasts).toHaveLength(1);
    useUiStore.getState().dismissToast(id);
    expect(useUiStore.getState().toasts).toHaveLength(0);
  });
});
