import type { Metadata } from 'next';
import Link from 'next/link';
import { FiHome, FiLock } from 'react-icons/fi';
import { Card, CardContent, getButtonClasses } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Acceso denegado',
};

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-[calc(100vh-14rem)] items-center justify-center py-8">
      <Card className="w-full max-w-md text-center">
        <CardContent className="space-y-4 py-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <FiLock className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Acceso restringido</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              No cuentas con los permisos necesarios para acceder a esta sección. Si crees que es un
              error, solicita el rol correspondiente a un administrador.
            </p>
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/" className={getButtonClasses({ variant: 'primary', size: 'md' })}>
              <FiHome className="h-4 w-4" aria-hidden="true" />
              Ir a cartelera
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
