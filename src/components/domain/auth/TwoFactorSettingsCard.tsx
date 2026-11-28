'use client';

import { useState, type FormEvent } from 'react';
import { FiCheckCircle, FiCopy, FiKey, FiShield, FiShieldOff } from 'react-icons/fi';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui';
import type { TwoFactorSetupResponse, User } from '@/interfaces';
import { parseApiError, validateTotpCode } from '@/lib';
import { authService } from '@/services';
import { useAuthStore, useUiStore } from '@/store';

export interface TwoFactorSettingsCardProps {
  user: User;
}

export function TwoFactorSettingsCard({ user }: TwoFactorSettingsCardProps) {
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const successToast = useUiStore((s) => s.success);
  const infoToast = useUiStore((s) => s.info);

  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const handleGenerate = async () => {
    setServerError(null);
    setIsBusy(true);
    try {
      const data = await authService.generateTwoFactor();
      setSetupData(data);
      setCode('');
    } catch (err) {
      setServerError(parseApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleEnable = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const err = validateTotpCode(code);
    if (err) {
      setCodeError(err);
      return;
    }

    setCodeError(null);
    setIsBusy(true);
    try {
      await authService.enableTwoFactor({ code: code.trim() });
      await refreshProfile();
      setSetupData(null);
      setCode('');
      successToast('Autenticación en dos pasos (2FA) activada correctamente.', '2FA Activado');
    } catch (error) {
      setServerError(parseApiError(error).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDisable = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const err = validateTotpCode(code);
    if (err) {
      setCodeError(err);
      return;
    }

    setCodeError(null);
    setIsBusy(true);
    try {
      await authService.disableTwoFactor({ code: code.trim() });
      await refreshProfile();
      setCode('');
      successToast('Autenticación en dos pasos (2FA) desactivada.', '2FA Desactivado');
    } catch (error) {
      setServerError(parseApiError(error).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCopySecret = async () => {
    if (!setupData?.secret) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      infoToast('Clave secreta copiada al portapapeles.');
    } catch {
      infoToast('Copia la clave manualmente desde el recuadro.');
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <FiShield className="h-5 w-5 text-amber-400" aria-hidden="true" />
            Verificación en dos pasos (2FA - TOTP)
          </CardTitle>
          <CardDescription>
            Protege tu cuenta usando Google Authenticator, Authy o cualquier app compatible con
            TOTP.
          </CardDescription>
        </div>
        <Badge variant={user.isTwoFactorEnabled ? 'success' : 'muted'} size="md" dot>
          {user.isTwoFactorEnabled ? 'Activo' : 'Inactivo'}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        {serverError && (
          <AlertBanner
            variant="error"
            message={serverError}
            onDismiss={() => setServerError(null)}
          />
        )}

        {user.isTwoFactorEnabled ? (
          <form onSubmit={handleDisable} className="space-y-4" noValidate>
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3.5 text-sm text-emerald-200">
              <FiCheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <p>
                Tu cuenta está protegida con 2FA. Si deseas desactivarlo, ingresa un código actual
                de tu aplicación autenticadora.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Código TOTP para desactivar"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  error={codeError}
                  leftIcon={<FiKey className="h-4 w-4" />}
                />
              </div>
              <Button
                type="submit"
                variant="danger"
                isLoading={isBusy}
                leftIcon={<FiShieldOff className="h-4 w-4" />}
              >
                Desactivar 2FA
              </Button>
            </div>
          </form>
        ) : setupData ? (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-5 sm:flex-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={setupData.qrCodeDataUrl}
                alt="Código QR para configurar autenticación en dos pasos"
                className="h-44 w-44 rounded-xl bg-white p-2 shadow-md"
              />
              <div className="flex-1 space-y-3 text-sm">
                <p className="font-medium text-[var(--text-primary)]">
                  1. Escanea este código QR con tu aplicación autenticadora.
                </p>
                <p className="text-[var(--text-secondary)]">
                  Si no puedes escanearlo, ingresa esta clave secreta manualmente:
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 font-mono text-xs text-amber-300 break-all">
                    {setupData.secret}
                  </code>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCopySecret}
                    aria-label="Copiar clave secreta"
                    leftIcon={<FiCopy className="h-4 w-4" />}
                  >
                    Copiar
                  </Button>
                </div>
              </div>
            </div>

            <form onSubmit={handleEnable} className="space-y-3" noValidate>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                2. Ingresa el código de 6 dígitos para confirmar y activar 2FA:
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    label="Código de verificación"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    error={codeError}
                    leftIcon={<FiKey className="h-4 w-4" />}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setSetupData(null);
                      setCode('');
                      setCodeError(null);
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" variant="gold" isLoading={isBusy}>
                    Activar 2FA
                  </Button>
                </div>
              </div>
            </form>
          </div>
        ) : (
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-sm text-[var(--text-secondary)]">
              Añade una capa adicional de seguridad solicitando un código temporal al iniciar
              sesión.
            </p>
            <Button
              variant="gold"
              onClick={handleGenerate}
              isLoading={isBusy}
              leftIcon={<FiShield className="h-4 w-4" />}
            >
              Configurar 2FA
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
