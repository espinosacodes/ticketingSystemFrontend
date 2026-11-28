'use client';

import { useEffect, useMemo, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { FiCalendar, FiCheckSquare, FiFilm, FiShield, FiTag } from 'react-icons/fi';
import { VALID_ROLES } from '@/interfaces';
import { registerUnauthorizedHandler } from '@/lib';
import { useAuthStore, useBookingStore, useUiStore } from '@/store';
import { ToastList } from '../ui';
import { Footer } from './Footer';
import { Navbar, type NavItem } from './Navbar';

export interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const router = useRouter();
  const initialize = useAuthStore((s) => s.initialize);
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);
  const warningToast = useUiStore((s) => s.warning);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      logout();
      useBookingStore.getState().resetBooking();
      warningToast('Tu sesión ha expirado. Inicia sesión nuevamente.', 'Sesión expirada');
      router.push('/login');
    });
    return () => registerUnauthorizedHandler(null);
  }, [logout, router, warningToast]);

  const roleNames = useMemo(() => (user?.roles ?? []).map((r) => r.name), [user]);

  const navItems: NavItem[] = useMemo(() => {
    const items: NavItem[] = [
      { label: 'Cartelera', href: '/', icon: <FiFilm className="h-4 w-4" aria-hidden="true" /> },
      {
        label: 'Funciones',
        href: '/showtimes',
        icon: <FiCalendar className="h-4 w-4" aria-hidden="true" />,
      },
    ];

    if (isAuthenticated) {
      items.push({
        label: 'Mis Reservas',
        href: '/my-reservations',
        icon: <FiTag className="h-4 w-4" aria-hidden="true" />,
      });
    }

    if (roleNames.includes(VALID_ROLES.COUNTER) || roleNames.includes(VALID_ROLES.ADMIN)) {
      items.push({
        label: 'Taquilla',
        href: '/counter/check-in',
        icon: <FiCheckSquare className="h-4 w-4" aria-hidden="true" />,
      });
    }

    if (roleNames.includes(VALID_ROLES.ADMIN)) {
      items.push({
        label: 'Administración',
        href: '/admin',
        icon: <FiShield className="h-4 w-4" aria-hidden="true" />,
      });
    }

    return items;
  }, [isAuthenticated, roleNames]);

  const handleLogout = () => {
    logout();
    useBookingStore.getState().resetBooking();
    router.push('/');
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        items={navItems}
        user={
          user
            ? {
                fullName: user.fullName,
                email: user.email,
                roles: roleNames,
              }
            : null
        }
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>

      <Footer />
      <ToastList toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
