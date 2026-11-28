'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FiArrowLeft, FiKey, FiLock, FiMail, FiShield } from 'react-icons/fi';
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
import { parseApiError, validateEmail, validateTotpCode } from '@/lib';
import { useAuthStore, useUiStore } from '@/store';

function getSafeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/';
  }
  if (raw.startsWith('/login') || raw.startsWith('/register')) {
    return '/';
  }
  return raw;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = getSafeRedirectPath(searchParams.get('from'));

  const login = useAuthStore((s) => s.login);
  const verifyTwoFactor = useAuthStore((s) => s.verifyTwoFactor);
  const cancelTwoFactor = useAuthStore((s) => s.cancelTwoFactor);
  const tempToken = useAuthStore((s) => s.tempToken);
  const isLoading = useAuthStore((s) => s.isLoading);
  const successToast = useUiStore((s) => s.success);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    totpCode?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const isTwoFactorStep = Boolean(tempToken);

  const handleCredentialsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const emailErr = validateEmail(email);
    const passwordErr = !password ? 'Ingresa tu contraseña.' : null;
    if (emailErr || passwordErr) {
      setFieldErrors({
        email: emailErr ?? undefined,
        password: passwordErr ?? undefined,
      });
      return;
    }

    setFieldErrors({});
    try {
      const result = await login({ email: email.trim().toLowerCase(), password });
      if (!result.requiresTwoFactor) {
        successToast('¡Bienvenido de nuevo a CineReserva!', 'Sesión iniciada');
        router.push(redirectTo);
        router.refresh();
      }
    } catch (err) {
      setServerError(parseApiError(err).message);
    }
  };

  const handleTwoFactorSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const codeErr = validateTotpCode(totpCode);
    if (codeErr) {
      setFieldErrors({ totpCode: codeErr });
      return;
    }

    setFieldErrors({});
    try {
      await verifyTwoFactor(totpCode.trim());
      successToast('Verificación en dos pasos completada.', 'Sesión iniciada');
      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setServerError(parseApiError(err).message);
    }
  };

  if (isTwoFactorStep) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <FiShield className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl">Verificación en dos pasos (2FA)</CardTitle>
          <CardDescription>
            Ingresa el código de 6 dígitos generado por tu aplicación autenticadora.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleTwoFactorSubmit} className="space-y-4" noValidate>
            {serverError && (
              <AlertBanner
                variant="error"
                message={serverError}
                onDismiss={() => setServerError(null)}
              />
            )}

            <Input
              label="Código TOTP (6 dígitos)"
              name="totpCode"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              error={fieldErrors.totpCode}
              leftIcon={<FiKey className="h-4 w-4" />}
              required
            />

            <Button type="submit" fullWidth isLoading={isLoading}>
              Verificar e ingresar
            </Button>

            <Button
              type="button"
              variant="ghost"
              fullWidth
              leftIcon={<FiArrowLeft className="h-4 w-4" />}
              onClick={() => {
                cancelTwoFactor();
                setTotpCode('');
                setServerError(null);
              }}
            >
              Volver al inicio de sesión
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">Iniciar sesión</CardTitle>
        <CardDescription>
          Accede con tu cuenta de CineReserva para reservar asientos o administrar el cine.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleCredentialsSubmit} className="space-y-4" noValidate>
          {serverError && (
            <AlertBanner
              variant="error"
              message={serverError}
              onDismiss={() => setServerError(null)}
            />
          )}

          <Input
            label="Correo electrónico"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="correo@cinereserva.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            leftIcon={<FiMail className="h-4 w-4" />}
            required
          />

          <PasswordInput
            label="Contraseña"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            leftIcon={<FiLock className="h-4 w-4" />}
            required
          />

          <Button type="submit" fullWidth isLoading={isLoading}>
            Ingresar
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[var(--text-secondary)]">
          ¿Aún no tienes cuenta?{' '}
          <Link href="/register" className="font-medium text-rose-400 hover:text-rose-300">
            Regístrate aquí
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
