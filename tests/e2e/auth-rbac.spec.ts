import { expect, test } from '@playwright/test';

const API_URL = '**/api/**';

function buildFakeJwt(roles: string[]): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'user-e2e-1',
      email: 'customer@cinereserva.com',
      roles,
      exp: Math.floor(Date.now() / 1000) + 7200,
    }),
  ).toString('base64url');
  return `${header}.${payload}.signature`;
}

test.describe('Authentication & RBAC Route Protection', () => {
  test('redirects unauthenticated users from protected routes to /login', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login\?from=%2Fadmin/);

    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login\?from=%2Fprofile/);
  });

  test('shows validation errors without window.alert and blocks customer from /admin', async ({
    page,
  }) => {
    const customerToken = buildFakeJwt(['customer']);
    const customerUser = {
      id: 'user-e2e-1',
      email: 'customer@cinereserva.com',
      fullName: 'Customer E2E',
      isActive: true,
      isTwoFactorEnabled: false,
      roles: [{ id: 3, name: 'customer' }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await page.route(API_URL, async (route) => {
      const url = route.request().url();
      if (url.endsWith('/api/auth/login')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ accessToken: customerToken, user: customerUser }),
        });
      }
      if (url.endsWith('/api/users/me')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(customerUser),
        });
      }
      if (url.includes('/api/movies')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ data: [], total: 0, limit: 9, offset: 0 }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.goto('/login');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByText(/correo electrónico es obligatorio/i)).toBeVisible();

    await page.getByLabel(/correo electrónico/i).fill('customer@cinereserva.com');
    await page.getByLabel(/^contraseña/i).fill('Customer123');
    await page.getByRole('button', { name: 'Ingresar' }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByText('Customer E2E')).toBeVisible();

    // Customer trying to access admin route must be redirected to /unauthorized
    await page.goto('/admin');
    await expect(page).toHaveURL('/unauthorized');
    await expect(page.getByText(/acceso restringido/i)).toBeVisible();
  });

  test('transitions to 2FA verification step when requiresTwoFactor is true', async ({ page }) => {
    await page.route('**/api/auth/login', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ requiresTwoFactor: true, tempToken: 'temp-token-e2e' }),
      });
    });

    await page.goto('/login');
    await page.getByLabel(/correo electrónico/i).fill('admin@cinereserva.com');
    await page.getByLabel(/^contraseña/i).fill('Admin123');
    await page.getByRole('button', { name: 'Ingresar' }).click();

    await expect(page.getByText(/verificación en dos pasos \(2fa\)/i)).toBeVisible();
    await expect(page.getByLabel(/código totp/i)).toBeVisible();
  });
});
