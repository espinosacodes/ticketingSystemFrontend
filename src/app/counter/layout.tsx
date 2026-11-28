'use client';

import type { ReactNode } from 'react';
import { FiCalendar, FiCheckSquare } from 'react-icons/fi';
import { Sidebar, type SidebarItem } from '@/components/layout';
import { Spinner } from '@/components/ui';
import { useRequireRole } from '@/hooks';
import { VALID_ROLES } from '@/interfaces';

const COUNTER_SIDEBAR_ITEMS: SidebarItem[] = [
  {
    label: 'Check-in de boletas',
    href: '/counter/check-in',
    icon: <FiCheckSquare className="h-4 w-4" aria-hidden="true" />,
  },
  {
    label: 'Estado de funciones',
    href: '/counter/showtimes',
    icon: <FiCalendar className="h-4 w-4" aria-hidden="true" />,
  },
];

export default function CounterLayout({ children }: { children: ReactNode }) {
  const { isReady, isAuthorized } = useRequireRole([VALID_ROLES.COUNTER, VALID_ROLES.ADMIN]);

  if (!isReady || !isAuthorized) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" label="Verificando permisos de taquilla..." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <Sidebar
        title="Taquilla / Counter"
        subtitle="Control de ingreso a salas"
        items={COUNTER_SIDEBAR_ITEMS}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
