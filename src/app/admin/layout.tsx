'use client';

import type { ReactNode } from 'react';
import {
  FiBarChart2,
  FiCalendar,
  FiFilm,
  FiGrid,
  FiKey,
  FiUsers,
} from 'react-icons/fi';
import { Sidebar, type SidebarItem } from '@/components/layout';
import { Spinner } from '@/components/ui';
import { useRequireRole } from '@/hooks';
import { VALID_ROLES } from '@/interfaces';

const ADMIN_SIDEBAR_ITEMS: SidebarItem[] = [
  {
    label: 'Reportes y Resumen',
    href: '/admin',
    icon: <FiBarChart2 className="h-4 w-4" aria-hidden="true" />,
    exact: true,
  },
  {
    label: 'Películas',
    href: '/admin/movies',
    icon: <FiFilm className="h-4 w-4" aria-hidden="true" />,
  },
  {
    label: 'Salas y Asientos',
    href: '/admin/rooms',
    icon: <FiGrid className="h-4 w-4" aria-hidden="true" />,
  },
  {
    label: 'Funciones',
    href: '/admin/showtimes',
    icon: <FiCalendar className="h-4 w-4" aria-hidden="true" />,
  },
  {
    label: 'Usuarios y Roles',
    href: '/admin/users',
    icon: <FiUsers className="h-4 w-4" aria-hidden="true" />,
  },
  {
    label: 'Roles del Sistema',
    href: '/admin/roles',
    icon: <FiKey className="h-4 w-4" aria-hidden="true" />,
  },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { isReady, isAuthorized } = useRequireRole([VALID_ROLES.ADMIN]);

  if (!isReady || !isAuthorized) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" label="Verificando permisos de administrador..." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <Sidebar
        title="Administración"
        subtitle="Gestión integral de CineReserva"
        items={ADMIN_SIDEBAR_ITEMS}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
