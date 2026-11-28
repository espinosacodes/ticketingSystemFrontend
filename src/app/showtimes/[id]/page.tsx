'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  FiCalendar,
  FiCheckCircle,
  FiLock,
  FiLogIn,
  FiMapPin,
  FiRefreshCw,
  FiTrash2,
} from 'react-icons/fi';
import { HoldCountdownBanner, SeatMapGrid } from '@/components/domain/cinema';
import { PageHeader } from '@/components/layout';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Spinner,
  getButtonClasses,
} from '@/components/ui';
import { VALID_ROLES, type ShowtimeSeat } from '@/interfaces';
import { formatCurrency, formatDateTime, formatSeatLabel, parseApiError } from '@/lib';
import { useAuthStore, useBookingStore, useUiStore } from '@/store';

const POLLING_INTERVAL_MS = 4000;

export default function ShowtimeSeatMapPage() {
  const params = useParams<{ id: string }>();
  const showtimeId = params.id;
  const router = useRouter();

  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const seatMap = useBookingStore((s) => s.seatMap);
  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const activeHolds = useBookingStore((s) => s.activeHolds);
  const isLoadingMap = useBookingStore((s) => s.isLoadingMap);
  const isHolding = useBookingStore((s) => s.isHolding);
  const isReleasingHoldId = useBookingStore((s) => s.isReleasingHoldId);
  const isConfirming = useBookingStore((s) => s.isConfirming);
  const bookingError = useBookingStore((s) => s.error);

  const fetchSeatMap = useBookingStore((s) => s.fetchSeatMap);
  const toggleSeatSelection = useBookingStore((s) => s.toggleSeatSelection);
  const clearSelection = useBookingStore((s) => s.clearSelection);
  const holdSelectedSeats = useBookingStore((s) => s.holdSelectedSeats);
  const releaseHold = useBookingStore((s) => s.releaseHold);
  const confirmActiveHolds = useBookingStore((s) => s.confirmActiveHolds);
  const resetBooking = useBookingStore((s) => s.resetBooking);

  const successToast = useUiStore((s) => s.success);
  const errorToast = useUiStore((s) => s.error);
  const infoToast = useUiStore((s) => s.info);

  const [nowMs, setNowMs] = useState(() => Date.now());

  const userRoles = useMemo(() => (user?.roles ?? []).map((r) => r.name), [user]);
  const canBookRole =
    userRoles.includes(VALID_ROLES.CUSTOMER) || userRoles.includes(VALID_ROLES.ADMIN);

  // Initial fetch + cleanup on unmount
  useEffect(() => {
    void fetchSeatMap(showtimeId, user?.id, false);
    return () => {
      resetBooking();
    };
  }, [showtimeId, user?.id, fetchSeatMap, resetBooking]);

  // Smart Polling (RF9) + immediate refresh on window focus
  useEffect(() => {
    const refreshSilently = () => {
      setNowMs(Date.now());
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void fetchSeatMap(showtimeId, user?.id, true);
    };

    const interval = setInterval(refreshSilently, POLLING_INTERVAL_MS);
    window.addEventListener('focus', refreshSilently);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshSilently);
    };
  }, [showtimeId, user?.id, fetchSeatMap]);

  const earliestHoldExpiration = useMemo(() => {
    if (activeHolds.length === 0) return null;
    return activeHolds
      .map((h) => h.expiresAt)
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0] ?? null;
  }, [activeHolds]);

  const handleHoldExpired = useCallback(() => {
    infoToast('El tiempo de bloqueo de tus asientos expiró. Se actualizó el mapa de sala.');
    void fetchSeatMap(showtimeId, user?.id, true);
  }, [fetchSeatMap, showtimeId, user?.id, infoToast]);

  const handleToggleSeat = (seat: ShowtimeSeat) => {
    if (!isAuthenticated) {
      infoToast('Inicia sesión para seleccionar y bloquear asientos.');
      return;
    }
    if (!canBookRole) {
      errorToast('Tu rol actual no tiene permisos para bloquear asientos.');
      return;
    }
    toggleSeatSelection(seat.id);
  };

  const handleHoldSeats = async () => {
    try {
      await holdSelectedSeats(showtimeId, user?.id);
      successToast('Asientos bloqueados por 5 minutos. ¡Confirma tu reserva antes de que expiren!');
    } catch (err) {
      errorToast(parseApiError(err).message, 'No se pudieron bloquear los asientos');
    }
  };

  const handleReleaseHold = async (holdId: string) => {
    try {
      await releaseHold(holdId, showtimeId, user?.id);
      infoToast('Asiento liberado correctamente.');
    } catch (err) {
      errorToast(parseApiError(err).message);
    }
  };

  const handleConfirmReservation = async () => {
    try {
      const reservation = await confirmActiveHolds(showtimeId, user?.id);
      successToast('¡Reserva confirmada! Tus boletas digitales están listas.', 'Compra exitosa');
      router.push(`/reservations/${reservation.id}`);
    } catch (err) {
      errorToast(parseApiError(err).message, 'Error al confirmar reserva');
    }
  };

  if (isLoadingMap && !seatMap) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" label="Cargando mapa de asientos..." />
      </div>
    );
  }

  if (!seatMap) {
    return (
      <div className="space-y-4">
        <PageHeader title="Función no encontrada" backHref="/showtimes" backLabel="Volver a funciones" />
        <AlertBanner
          variant="error"
          message={bookingError ?? 'No se pudo cargar el mapa de asientos.'}
        />
      </div>
    );
  }

  const isShowtimeStarted = new Date(seatMap.startTime).getTime() <= nowMs;

  const selectedSeatsList = seatMap.seats.filter((s) => selectedSeatIds.includes(s.id));
  const selectedSubtotal = selectedSeatsList.length * seatMap.price;
  const heldSubtotal = activeHolds.length * seatMap.price;

  return (
    <div className="space-y-6">
      <PageHeader
        title={seatMap.movieTitle}
        subtitle={`${seatMap.roomName} · ${formatDateTime(seatMap.startTime)}`}
        backHref="/showtimes"
        backLabel="Volver a cartelera de funciones"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void fetchSeatMap(showtimeId, user?.id, true)}
            leftIcon={<FiRefreshCw className="h-4 w-4" />}
          >
            Actualizar mapa
          </Button>
        }
      />

      {bookingError && <AlertBanner variant="error" message={bookingError} />}

      {isShowtimeStarted && (
        <AlertBanner
          variant="warning"
          title="Función ya iniciada"
          message="Esta función ya inició o finalizó, por lo que no se pueden crear nuevos bloqueos de asientos."
        />
      )}

      {earliestHoldExpiration && (
        <HoldCountdownBanner expiresAt={earliestHoldExpiration} onExpire={handleHoldExpired} />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Seat Map Panel */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Mapa de asientos en vivo</CardTitle>
              <p className="text-xs text-[var(--text-muted)]">
                Actualización automática cada 4 segundos
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="success" size="sm">
                Disponibles: {seatMap.availableSeats}
              </Badge>
              <Badge variant="warning" size="sm">
                Bloqueados: {seatMap.heldSeats}
              </Badge>
              <Badge variant="muted" size="sm">
                Ocupados: {seatMap.occupiedSeats}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <SeatMapGrid
              seats={seatMap.seats}
              selectedSeatIds={selectedSeatIds}
              onToggleSeat={handleToggleSeat}
              readOnly={isShowtimeStarted || !isAuthenticated || !canBookRole}
            />
          </CardContent>
        </Card>

        {/* Booking Summary Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Resumen de función</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <FiMapPin className="h-4 w-4 text-sky-400" />
                  Sala
                </span>
                <span className="font-medium text-[var(--text-primary)]">{seatMap.roomName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <FiCalendar className="h-4 w-4 text-rose-400" />
                  Horario
                </span>
                <span className="font-medium text-[var(--text-primary)]">
                  {formatDateTime(seatMap.startTime)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="text-[var(--text-secondary)]">Precio por boleta</span>
                <span className="text-base font-bold text-amber-400">
                  {formatCurrency(seatMap.price)}
                </span>
              </div>
            </CardContent>
          </Card>

          {!isAuthenticated ? (
            <Card>
              <CardContent className="space-y-3 text-center py-6">
                <p className="text-sm text-[var(--text-secondary)]">
                  Inicia sesión con tu cuenta para seleccionar asientos y generar tus boletas.
                </p>
                <Link
                  href={`/login?from=/showtimes/${showtimeId}`}
                  className={getButtonClasses({ variant: 'primary', fullWidth: true })}
                >
                  <FiLogIn className="h-4 w-4" aria-hidden="true" />
                  Iniciar sesión para reservar
                </Link>
              </CardContent>
            </Card>
          ) : !canBookRole ? (
            <AlertBanner
              variant="info"
              title="Vista de solo consulta"
              message="Las cuentas con rol Counter no realizan compras de boletas; utiliza el panel de Taquilla para validar ingresos."
            />
          ) : (
            <>
              {/* Step 1: Hold selected seats */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">1. Asientos seleccionados</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedSeatsList.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Haz clic sobre los asientos disponibles en el mapa para seleccionarlos.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedSeatsList.map((seat) => (
                          <Badge key={seat.id} variant="brand" size="md">
                            {formatSeatLabel(seat.row, seat.column)}
                            {seat.type === 'VIP' ? ' · VIP' : ''}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[var(--text-secondary)]">Subtotal selección</span>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {formatCurrency(selectedSubtotal)}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={clearSelection}
                          disabled={isHolding}
                        >
                          Limpiar
                        </Button>
                        <Button
                          variant="gold"
                          size="sm"
                          fullWidth
                          isLoading={isHolding}
                          disabled={isShowtimeStarted}
                          onClick={handleHoldSeats}
                          leftIcon={<FiLock className="h-4 w-4" />}
                        >
                          Bloquear ({selectedSeatsList.length})
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Step 2: Confirm active holds */}
              <Card className={activeHolds.length > 0 ? 'border-emerald-500/40' : ''}>
                <CardHeader>
                  <CardTitle className="text-sm">
                    2. Mis bloqueos activos ({activeHolds.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {activeHolds.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Primero bloquea tus asientos seleccionados para asegurarlos durante 5 minutos.
                    </p>
                  ) : (
                    <>
                      <ul className="space-y-2">
                        {activeHolds.map((hold) => (
                          <li
                            key={hold.holdId}
                            className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
                          >
                            <span className="font-mono font-semibold text-emerald-300">
                              Asiento {formatSeatLabel(hold.row, hold.column)}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              isLoading={isReleasingHoldId === hold.holdId}
                              onClick={() => handleReleaseHold(hold.holdId)}
                              aria-label={`Liberar asiento ${formatSeatLabel(hold.row, hold.column)}`}
                              leftIcon={<FiTrash2 className="h-3.5 w-3.5 text-rose-400" />}
                            >
                              Liberar
                            </Button>
                          </li>
                        ))}
                      </ul>

                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                        <span className="text-sm text-[var(--text-secondary)]">Total a confirmar</span>
                        <span className="text-lg font-bold text-emerald-400">
                          {formatCurrency(heldSubtotal)}
                        </span>
                      </div>

                      <Button
                        variant="primary"
                        fullWidth
                        isLoading={isConfirming}
                        onClick={handleConfirmReservation}
                        leftIcon={<FiCheckCircle className="h-4 w-4" />}
                      >
                        Confirmar reserva y generar boletas
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
