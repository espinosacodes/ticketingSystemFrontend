import { expect, test } from '@playwright/test';

function buildFakeJwt(roles: string[]): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'user-e2e-2',
      email: 'counter@cinereserva.com',
      roles,
      exp: Math.floor(Date.now() / 1000) + 7200,
    }),
  ).toString('base64url');
  return `${header}.${payload}.signature`;
}

test.describe('Catalog, Booking & Counter Check-in', () => {
  test('renders public catalog and navigates to movie details', async ({ page }) => {
    const movie = {
      id: '11111111-1111-4111-8111-111111111111',
      title: 'Inception',
      synopsis: 'Un ladrón roba secretos a través de los sueños.',
      durationMinutes: 148,
      genre: 'Sci-Fi',
      rating: '+12',
      createdAt: new Date().toISOString(),
    };

    await page.route('**/api/movies**', async (route) => {
      const url = route.request().url();
      if (url.includes(movie.id)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(movie),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [movie], total: 1, limit: 9, offset: 0 }),
      });
    });

    await page.route('**/api/showtimes**', async (route) => {
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.goto('/');
    await expect(page.getByText('Inception')).toBeVisible();
    await page.getByRole('link', { name: /ver detalle/i }).click();
    await expect(page).toHaveURL(`/movies/${movie.id}`);
    await expect(page.getByText(/un ladrón roba secretos/i)).toBeVisible();
  });

  test('counter validates ticket UUID and shows GRANTED banner', async ({ page, context }) => {
    const token = buildFakeJwt(['counter']);
    const ticketCode = '550e8400-e29b-41d4-a716-446655440000';
    const counterUser = {
      id: 'user-e2e-2',
      email: 'counter@cinereserva.com',
      fullName: 'Counter E2E',
      isActive: true,
      isTwoFactorEnabled: false,
      roles: [{ id: 2, name: 'counter' }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await context.addCookies([
      { name: 'cinereserva_token', value: token, domain: 'localhost', path: '/' },
      { name: 'cinereserva_roles', value: 'counter', domain: 'localhost', path: '/' },
    ]);

    await page.route('**/api/**', async (route) => {
      const url = route.request().url();
      if (url.endsWith('/api/users/me')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(counterUser),
        });
      }
      if (url.includes('/api/showtimes')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      if (url.includes(`/api/tickets/validate/${ticketCode}`)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access: 'GRANTED',
            ticketCode,
            usedAt: new Date().toISOString(),
            seat: { row: 1, column: 4 },
            showtime: {
              id: 'st-1',
              startTime: new Date().toISOString(),
              movie: 'Inception',
              room: 'Sala Principal',
            },
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto('/counter/check-in');
    await page.getByLabel(/código único de boleta/i).fill(ticketCode);
    await page.getByRole('button', { name: /validar ingreso/i }).click();

    await expect(page.getByRole('heading', { name: 'ACCESO PERMITIDO' })).toBeVisible();
    await expect(page.getByText('Asiento A4', { exact: true })).toBeVisible();
  });
});
