'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiCheck, FiLock, FiMail, FiUser } from 'react-icons/fi';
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
import { parseApiError, validateEmail, validateFullName, validatePassword } from '@/lib';
import { useAuthStore, useUiStore } from '@/store';

export function RegisterForm() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);
  const successToast = useUiStore((s) => s.success);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const passwordChecks = [
    { label: 'Mínimo 8 caracteres', met: password.length >= 8 },
    { label: 'Al menos una mayúscula', met: /[A-Z]/.test(password) },
    { label: 'Al menos una minúscula', met: /[a-z]/.test(password) },
    { label: 'Al menos un número', met: /\d/.test(password) },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const errors: Record<string, string | undefined> = {
      fullName: validateFullName(fullName) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirmPassword:
        password !== confirmPassword ? 'Las contraseñas no coinciden.' : undefined,
    };

    if (Object.values(errors).some(Boolean)) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      successToast('Tu cuenta ha sido creada exitosamente.', '¡Bienvenido!');
      router.push('/');
      router.refresh();
    } catch (err) {
      setServerError(parseApiError(err).message);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">Crear cuenta de cliente</CardTitle>
        <CardDescription>
          Regístrate para bloquear asientos, confirmar tus boletas digitales y ver tu historial.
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

          <Input
            label="Nombre completo"
            name="fullName"
            autoComplete="name"
            placeholder="Jane Doe"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={fieldErrors.fullName}
            leftIcon={<FiUser className="h-4 w-4" />}
            required
          />

          <Input
            label="Correo electrónico"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="jane@cinereserva.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            leftIcon={<FiMail className="h-4 w-4" />}
            required
          />

          <PasswordInput
            label="Contraseña"
            name="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            leftIcon={<FiLock className="h-4 w-4" />}
            required
          />

          <ul className="grid grid-cols-2 gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-3 text-xs">
            {passwordChecks.map((check) => (
              <li
                key={check.label}
                className={`flex items-center gap-1.5 ${
                  check.met ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                }`}
              >
                <FiCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{check.label}</span>
              </li>
            ))}
          </ul>

          <PasswordInput
            label="Confirmar contraseña"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
            leftIcon={<FiLock className="h-4 w-4" />}
            required
          />

          <Button type="submit" fullWidth isLoading={isLoading}>
            Crear cuenta
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[var(--text-secondary)]">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-medium text-rose-400 hover:text-rose-300">
            Inicia sesión
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
