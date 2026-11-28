import { beforeEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '@/lib/http/axios-client';
import { authService, roomsService, ticketsService } from '@/services';

vi.mock('@/lib/http/axios-client', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('API Services', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('omits empty specialSeats array in roomsService.create to satisfy @ArrayNotEmpty()', async () => {
    vi.mocked(httpClient.post).mockResolvedValueOnce({ data: { id: 'room-1' } });

    await roomsService.create({
      name: 'Sala 2',
      rows: 5,
      columns: 6,
      specialSeats: [],
    });

    expect(httpClient.post).toHaveBeenCalledWith('/rooms', {
      name: 'Sala 2',
      rows: 5,
      columns: 6,
    });
  });

  it('sends tempToken as Bearer header in authService.authenticateTwoFactor', async () => {
    vi.mocked(httpClient.post).mockResolvedValueOnce({ data: { accessToken: 'ok' } });

    await authService.authenticateTwoFactor('temp-token-xyz', { code: '654321' });

    expect(httpClient.post).toHaveBeenCalledWith(
      '/auth/2fa/authenticate',
      { code: '654321' },
      { headers: { Authorization: 'Bearer temp-token-xyz' } },
    );
  });

  it('trims code and forwards optional showtimeId in ticketsService.validateTicket', async () => {
    vi.mocked(httpClient.post).mockResolvedValueOnce({ data: { access: 'GRANTED' } });

    await ticketsService.validateTicket('  550e8400-e29b-41d4-a716-446655440000  ', {
      showtimeId: 'st-1',
    });

    expect(httpClient.post).toHaveBeenCalledWith(
      '/tickets/validate/550e8400-e29b-41d4-a716-446655440000',
      { showtimeId: 'st-1' },
    );
  });
});
