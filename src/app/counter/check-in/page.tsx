'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { FiCheckCircle, FiSearch, FiTag } from 'react-icons/fi';
import {
  TicketValidationResultCard,
  type CheckInOutcome,
} from '@/components/domain/counter';
import { PageHeader } from '@/components/layout';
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
  Select,
} from '@/components/ui';
import type { Showtime, Ticket } from '@/interfaces';
import { formatDateTime, formatSeatLabel, isValidUuid, parseApiError } from '@/lib';
import { showtimesService, ticketsService } from '@/services';
import { useUiStore } from '@/store';

export default function CounterCheckInPage() {
  const successToast = useUiStore((s) => s.success);
  const errorToast = useUiStore((s) => s.error);

  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [selectedShowtimeId, setSelectedShowtimeId] = useState('');
  const [ticketCode, setTicketCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  const [inspectedTicket, setInspectedTicket] = useState<Ticket | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);

  const [isValidating, setIsValidating] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<CheckInOutcome | null>(null);
  const [recentHistory, setRecentHistory] = useState<CheckInOutcome[]>([]);

  useEffect(() => {
    let cancelled = false;
    showtimesService
      .findAll()
      .then((data) => {
        if (!cancelled) setShowtimes(data);
      })
      .catch(() => {
        // Optional dropdown, non-blocking
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const validateCodeFormat = (): string | null => {
    const trimmed = ticketCode.trim();
    if (!trimmed) {
      setCodeError('Ingresa o escanea el código único de la boleta.');
      return null;
    }
    if (!isValidUuid(trimmed)) {
      setCodeError('El código de la boleta debe tener formato UUID válido.');
      return null;
    }
    setCodeError(null);
    return trimmed;
  };

  const handleInspect = async () => {
    const code = validateCodeFormat();
    if (!code) return;

    setInspectError(null);
    setInspectedTicket(null);
    setIsInspecting(true);
    try {
      const ticket = await ticketsService.findByCode(code);
      setInspectedTicket(ticket);
    } catch (err) {
      setInspectError(parseApiError(err).message);
    } finally {
      setIsInspecting(false);
    }
  };

  const handleValidateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const code = validateCodeFormat();
    if (!code) return;

    setInspectError(null);
    setIsValidating(true);
    try {
      const result = await ticketsService.validateTicket(
        code,
        selectedShowtimeId ? { showtimeId: selectedShowtimeId } : undefined,
      );
      const outcome: CheckInOutcome = {
        status: 'GRANTED',
        code,
        timestamp: new Date().toISOString(),
        result,
      };
      setLastOutcome(outcome);
      setRecentHistory((prev) => [outcome, ...prev].slice(0, 10));
      setInspectedTicket(null);
      setTicketCode('');
      successToast(
        `Acceso permitido — Asiento ${formatSeatLabel(result.seat.row, result.seat.column)}`,
        'Check-in exitoso',
      );
    } catch (err) {
      const apiError = parseApiError(err);
      const outcome: CheckInOutcome = {
        status: 'DENIED',
        code,
        timestamp: new Date().toISOString(),
        errorStatusCode: apiError.statusCode,
        errorMessage: apiError.message,
      };
      setLastOutcome(outcome);
      setRecentHistory((prev) => [outcome, ...prev].slice(0, 10));
      errorToast(apiError.message, 'Ingreso denegado');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Validación de boletas en puerta (RF14)"
        subtitle="Verifica y marca boletas como utilizadas para controlar el acceso a sala y evitar reingresos."
      />

      <Card>
        <CardHeader>
          <CardTitle>Escaneo / ingreso de código de boleta</CardTitle>
          <CardDescription>
            Opcionalmente selecciona la función que estás recibiendo para rechazar boletas de otros
            horarios.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleValidateSubmit} className="space-y-4" noValidate>
            <Select
              label="Función en puerta (opcional)"
              placeholder="Cualquier función (sin restricción de horario)"
              value={selectedShowtimeId}
              onChange={(e) => setSelectedShowtimeId(e.target.value)}
              options={showtimes.map((s) => ({
                value: s.id,
                label: `${s.movie?.title ?? 'Película'} · ${s.room?.name ?? 'Sala'} · ${formatDateTime(s.startTime)}`,
              }))}
            />

            <Input
              label="Código único de boleta (UUID)"
              placeholder="Pega o escanea el código QR / UUID del cliente"
              value={ticketCode}
              onChange={(e) => {
                setTicketCode(e.target.value);
                if (codeError) setCodeError(null);
              }}
              error={codeError}
              leftIcon={<FiTag className="h-4 w-4" />}
              required
            />

            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                variant="primary"
                isLoading={isValidating}
                leftIcon={<FiCheckCircle className="h-4 w-4" />}
              >
                Validar ingreso (Check-in)
              </Button>
              <Button
                type="button"
                variant="secondary"
                isLoading={isInspecting}
                onClick={handleInspect}
                leftIcon={<FiSearch className="h-4 w-4" />}
              >
                Solo consultar detalles
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {inspectError && (
        <AlertBanner
          variant="error"
          title="No se pudo consultar la boleta"
          message={inspectError}
          onDismiss={() => setInspectError(null)}
        />
      )}

      {inspectedTicket && (
        <Card className="border-sky-500/40">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Vista previa de boleta (sin registrar ingreso)</CardTitle>
              <CardDescription>
                Código: <span className="font-mono">{inspectedTicket.code}</span>
              </CardDescription>
            </div>
            <Badge
              variant={
                inspectedTicket.status === 'VALID'
                  ? 'success'
                  : inspectedTicket.status === 'USED'
                    ? 'warning'
                    : 'danger'
              }
              size="md"
              dot
            >
              {inspectedTicket.status}
            </Badge>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs text-[var(--text-muted)]">Película</span>
              <p className="font-medium text-[var(--text-primary)]">
                {inspectedTicket.reservation?.showtime?.movie?.title ?? '—'}
              </p>
            </div>
            <div>
              <span className="text-xs text-[var(--text-muted)]">Sala y Asiento</span>
              <p className="font-medium text-[var(--text-primary)]">
                {inspectedTicket.reservation?.showtime?.room?.name ?? '—'} · Asiento{' '}
                {inspectedTicket.seat
                  ? formatSeatLabel(inspectedTicket.seat.row, inspectedTicket.seat.column)
                  : '—'}{' '}
                ({inspectedTicket.seat?.type ?? 'NORMAL'})
              </p>
            </div>
            <div>
              <span className="text-xs text-[var(--text-muted)]">Titular</span>
              <p className="font-medium text-[var(--text-primary)]">
                {inspectedTicket.reservation?.user?.fullName ??
                  inspectedTicket.reservation?.user?.email ??
                  '—'}
              </p>
            </div>
            <div>
              <span className="text-xs text-[var(--text-muted)]">Horario de función</span>
              <p className="font-medium text-[var(--text-primary)]">
                {inspectedTicket.reservation?.showtime?.startTime
                  ? formatDateTime(inspectedTicket.reservation.showtime.startTime)
                  : '—'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {lastOutcome && <TicketValidationResultCard outcome={lastOutcome} />}

      {recentHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Últimos intentos de ingreso en esta sesión ({recentHistory.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--border-subtle)] p-0">
            {recentHistory.map((item, idx) => (
              <div
                key={`${item.code}-${item.timestamp}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <Badge variant={item.status === 'GRANTED' ? 'success' : 'danger'} size="sm">
                    {item.status === 'GRANTED' ? 'PERMITIDO' : 'DENEGADO'}
                  </Badge>
                  <span className="font-mono text-[var(--text-secondary)]">
                    {item.code.slice(0, 13)}…
                  </span>
                  <span className="text-[var(--text-primary)]">
                    {item.status === 'GRANTED' && item.result
                      ? `${item.result.showtime.movie} · Asiento ${formatSeatLabel(item.result.seat.row, item.result.seat.column)}`
                      : item.errorMessage}
                  </span>
                </div>
                <span className="text-[var(--text-muted)]">{formatDateTime(item.timestamp)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
