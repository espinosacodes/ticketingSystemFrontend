'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiLogIn, FiLogOut, FiMenu, FiUser, FiUserPlus, FiX } from 'react-icons/fi';
import { BrandLogo } from './BrandLogo';
import { Badge, Button, getButtonClasses } from '../ui';

export interface NavItem {
  label: string;
  href: string;
  icon?: ReactNode;
}

export interface NavbarUserSummary {
  fullName: string;
  email: string;
  roles: string[];
}

export interface NavbarProps {
  items: NavItem[];
  user: NavbarUserSummary | null;
  onLogout?: () => void;
}

export function Navbar({ items, user, onLogout }: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActiveLink = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
          {items.map((item) => {
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-rose-500/15 text-rose-300'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                href="/profile"
                className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 hover:border-[var(--border-strong)] transition-colors"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/20 text-rose-300">
                  <FiUser className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="flex flex-col text-left leading-tight">
                  <span className="max-w-[140px] truncate text-xs font-semibold text-[var(--text-primary)]">
                    {user.fullName || user.email}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {user.roles.join(' · ')}
                  </span>
                </span>
              </Link>
              {onLogout && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogout}
                  leftIcon={<FiLogOut className="h-4 w-4" />}
                >
                  Salir
                </Button>
              )}
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={getButtonClasses({ variant: 'ghost', size: 'sm' })}
              >
                <FiLogIn className="h-4 w-4" aria-hidden="true" />
                Iniciar sesión
              </Link>
              <Link
                href="/register"
                className={getButtonClasses({ variant: 'primary', size: 'sm' })}
              >
                <FiUserPlus className="h-4 w-4" aria-hidden="true" />
                Registrarse
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] md:hidden cursor-pointer"
        >
          {mobileOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {items.map((item) => {
              const active = isActiveLink(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={[
                    'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium',
                    active
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {item.icon}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="text-sm font-medium text-[var(--text-primary)]"
                  >
                    {user.fullName || user.email}
                  </Link>
                  <div className="flex gap-1">
                    {user.roles.map((role) => (
                      <Badge key={role} variant="brand" size="sm">
                        {role}
                      </Badge>
                    ))}
                  </div>
                </div>
                {onLogout && (
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    leftIcon={<FiLogOut className="h-4 w-4" />}
                  >
                    Cerrar sesión
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={getButtonClasses({ variant: 'secondary', size: 'sm', fullWidth: true })}
                >
                  Iniciar sesión
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className={getButtonClasses({ variant: 'primary', size: 'sm', fullWidth: true })}
                >
                  Registrarse
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
