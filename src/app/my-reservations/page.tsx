'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiArrowRight, FiSearch, FiTag } from 'react-icons/fi';
import { PageHeader } from '@/components/layout';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Pagination,
  Spinner,
  getButtonClasses,
} from '@/components/ui';
import { useRequireRole } from '@/hooks';
import { VALID_ROLES, type Reservation, type ReservationStatus } from '@/interfaces';
import { formatCurrency, formatDateTime, isValidUuid, parseApiError } from '@/lib';
import { reservationsService } from '@/services';
import { useAuthStore, useBookingStore } from '@/store';

const PAGE_SIZE = 6;

const STATUS_BADGE: Record<
  ReservationStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' }
> = {
  CONFIRMED: { label: 'Confirmada', variant: 'success' },
  PENDING: { label: 'Pendiente', variant: 'warning' },
  CANCELLED: { label: 'Cancelada', variant: 'danger' },
};

export default function MyReservationsPage() {
  const router = useRouter();
  const { isReady, isAuthorized } = useRequireRole();
  const user = useAuthStore((s) => s.user);
  const savedReservationIdsByUser = useBookingStore((s) => s.savedReservationIdsByUser);
  const recordUserReservation = useBookingStore((s) => s.recordUserReservation);

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lookupId, setLookupId] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [page, setPage] = useState(1);

  const isAdmin = useMemo(
    () => (user?.roles ?? []).some((r) => r.name === VALID_ROLES.ADMIN),
    [user],
  );

  const savedIds = useMemo(
    () => (user ? (savedReservationIdsByUser[user.id] ?? []) : []),
    [user, savedReservationIdsByUser],
  );

  useEffect(() => {
    if (!isReady || !isAuthorized || !user) return;
    const currentUserId = user.id;

    let cancelled = false;
    async function loadReservations() {
      setIsLoading(true);
      setError(null);
      try {
        if (isAdmin) {
          const all = await reservationsService.findAll();
          const sorted = all
            .slice()
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          if (!cancelled) setReservations(sorted);
        } else {
          const settled = await Promise.allSettled(
            savedIds.map((id) => reservationsService.findOne(id)),
          );
          const loaded = settled
            .filter(
              (r): r is PromiseFulfilledResult<Reservation> =>
                r.status === 'fulfilled' && r.value.user?.id === currentUserId,
            )
            .map((r) => r.value)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          if (!cancelled) setReservations(loaded);
        }
      } catch (err) {
        if (!cancelled) setError(parseApiError(err).message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadReservations();
    return () => {
      cancelled = true;
    };
  }, [isReady, isAuthorized, user, isAdmin, savedIds]);

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const trimmed = lookupId.trim();
    if (!isValidUuid(trimmed)) {
      setLookupError('Ingresa un ID de reserva válido (formato UUID).');
      return;
    }

    setIsLookingUp(true);
    try {
      const res = await reservationsService.findOne(trimmed);
      if (user) {
        recordUserReservation(user.id, res.id);
      }
      router.push(`/reservations/${res.id}`);
    } catch (err) {
      setLookupError(parseApiError(err).message);
    } finally {
      setIsLookingUp(false);
    }
  };

  if (!isReady || !isAuthorized || !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" label="Cargando reservas..." />
      </div>
    );
  }

  const paginated = reservations.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAdmin ? 'Historial de reservas (Admin)' : 'Mis reservas y boletas'}
        subtitle={
          isAdmin
            ? 'Consulta todas las reservas registradas en el sistema y accede a sus boletas.'
            : 'Revisa tus reservas confirmadas en este navegador o consulta cualquier reserva por su ID.'
        }
      />

      {/* Lookup by UUID */}
      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={handleLookupSubmit}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            noValidate
          >
            <div className="flex-1">
              <Input
                label="Consultar reserva por ID (UUID)"
                placeholder="ej. 550e8400-e29b-41d4-a716-446655440000"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                error={lookupError}
                leftIcon={<FiSearch className="h-4 w-4" />}
              />
            </div>
            <Button type="submit" variant="secondary" isLoading={isLookingUp}>
              Buscar boletas
            </Button>
          </form>
        </CardContent>
      </Card>

      {error && <AlertBanner variant="error" message={error} />}

      {isLoading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={<FiTag className="h-6 w-6" />}
          title="Aún no tienes reservas registradas"
          description="Explora la cartelera, elige tus asientos y confirma tu primera compra para ver tus boletas aquí."
          action={
            <Link
              href="/showtimes"
              className={getButtonClasses({ variant: 'primary', size: 'md' })}
            >
              Ver cartelera de funciones
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {paginated.map((reservation) => {
              const badge = STATUS_BADGE[reservation.status];
              return (
                <Card key={reservation.id} interactive>
                  <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          #{reservation.id.slice(0, 8)}
                        </span>
                        <Badge variant={badge.variant} size="sm" dot>
                          {badge.label}
                        </Badge>
                        {isAdmin && reservation.user && (
                          <Badge variant="default" size="sm">
                            {reservation.user.email}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        Función:{' '}
                        {reservation.showtime?.startTime
                          ? formatDateTime(reservation.showtime.startTime)
                          : '—'}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        Comprada el {formatDateTime(reservation.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Total
                        </p>
                        <p className="text-base font-bold text-amber-400">
                          {formatCurrency(reservation.totalPrice)}
                        </p>
                      </div>
                      <Link
                        href={`/reservations/${reservation.id}`}
                        className={getButtonClasses({ variant: 'primary', size: 'sm' })}
                      >
                        Ver boletas
                        <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Pagination
            currentPage={page}
            totalItems={reservations.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
