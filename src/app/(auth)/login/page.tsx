import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoginForm } from '@/components/domain/auth';
import { Spinner } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Iniciar sesión',
};

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center py-8">
      <Suspense fallback={<Spinner size="lg" label="Cargando formulario..." />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
