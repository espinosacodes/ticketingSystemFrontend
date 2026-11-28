'use client';

import { useState, type FormEvent } from 'react';
import { FiLock, FiMail, FiSave, FiUser } from 'react-icons/fi';
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  PasswordInput,
} from '@/components/ui';
import type { UpdateProfilePayload, User } from '@/interfaces';
import { parseApiError, validateEmail, validateFullName, validatePassword } from '@/lib';
import { usersService } from '@/services';
import { useAuthStore, useUiStore } from '@/store';

export interface ProfileFormProps {
  user: User;
}

export function ProfileForm({ user }: ProfileFormProps) {
  const setUser = useAuthStore((s) => s.setUser);
  const successToast = useUiStore((s) => s.success);

  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const errors: Record<string, string | undefined> = {
      fullName: validateFullName(fullName) ?? undefined,
      email: validateEmail(email) ?? undefined,
    };

    const wantsPasswordChange = Boolean(newPassword || currentPassword || confirmNewPassword);
    if (wantsPasswordChange) {
      errors.currentPassword = !currentPassword
        ? 'Ingresa tu contraseña actual para confirmar el cambio.'
        : undefined;
      errors.newPassword = validatePassword(newPassword) ?? undefined;
      errors.confirmNewPassword =
        newPassword !== confirmNewPassword ? 'Las nuevas contraseñas no coinciden.' : undefined;
    }

    if (Object.values(errors).some(Boolean)) {
      setFieldErrors(errors);
      return;
    }

    const payload: UpdateProfilePayload = {};
    const trimmedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName !== user.fullName) payload.fullName = trimmedName;
    if (normalizedEmail !== user.email) payload.email = normalizedEmail;
    if (wantsPasswordChange) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    if (Object.keys(payload).length === 0) {
      successToast('No hay cambios pendientes por guardar.');
      return;
    }

    setFieldErrors({});
    setIsSaving(true);
    try {
      const updated = await usersService.updateMe(payload);
      setUser(updated);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      successToast('Tu perfil fue actualizado correctamente.', 'Perfil actualizado');
    } catch (err) {
      setServerError(parseApiError(err).message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Información personal y contraseña</CardTitle>
        <CardDescription>
          Actualiza tu nombre, correo electrónico o cambia tu contraseña de acceso.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {serverError && (
            <AlertBanner
              variant="error"
              message={serverError}
              onDismiss={() => setServerError(null)}
            />
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nombre completo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={fieldErrors.fullName}
              leftIcon={<FiUser className="h-4 w-4" />}
              required
            />
            <Input
              label="Correo electrónico"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              leftIcon={<FiMail className="h-4 w-4" />}
              required
            />
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Cambiar contraseña (opcional)
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <PasswordInput
                label="Contraseña actual"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                error={fieldErrors.currentPassword}
                leftIcon={<FiLock className="h-4 w-4" />}
              />
              <PasswordInput
                label="Nueva contraseña"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                error={fieldErrors.newPassword}
                leftIcon={<FiLock className="h-4 w-4" />}
              />
              <PasswordInput
                label="Confirmar nueva"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                error={fieldErrors.confirmNewPassword}
                leftIcon={<FiLock className="h-4 w-4" />}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" isLoading={isSaving} leftIcon={<FiSave className="h-4 w-4" />}>
              Guardar cambios
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
