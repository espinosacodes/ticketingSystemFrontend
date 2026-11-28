'use client';

import { ProfileForm, TwoFactorSettingsCard } from '@/components/domain/auth';
import { PageHeader } from '@/components/layout';
import { Badge, Card, CardContent, Spinner } from '@/components/ui';
import { useRequireRole } from '@/hooks';
import { formatDate } from '@/lib';
import { useAuthStore } from '@/store';

export default function ProfilePage() {
  const { isReady, isAuthorized } = useRequireRole();
  const user = useAuthStore((s) => s.user);

  if (!isReady || !isAuthorized || !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" label="Cargando perfil..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Mi perfil y seguridad"
        subtitle="Administra tus datos personales, contraseña y verificación en dos pasos."
      />

      <Card>
        <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-base font-semibold text-[var(--text-primary)]">{user.fullName}</p>
            <p className="text-sm text-[var(--text-secondary)]">{user.email}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Miembro desde {formatDate(user.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(user.roles ?? []).map((role) => (
              <Badge key={role.id} variant="brand" size="md">
                {role.name}
              </Badge>
            ))}
            <Badge variant={user.isActive ? 'success' : 'danger'} size="md" dot>
              {user.isActive ? 'Cuenta activa' : 'Inactiva'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <ProfileForm key={`${user.id}-${user.updatedAt}`} user={user} />
      <TwoFactorSettingsCard user={user} />
    </div>
  );
}
