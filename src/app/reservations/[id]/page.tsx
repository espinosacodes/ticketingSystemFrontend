'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { FiCheckCircle } from 'react-icons/fi';
import { TicketCard } from '@/components/domain/cinema';
import { PageHeader } from '@/components/layout';
import { AlertBanner, Badge, Card, CardContent, Spinner } from '@/components/ui';
import { useRequireRole } from '@/hooks';
import type { Reservation, Showtime, Ticket } from '@/interfaces';
import { formatCurrency, formatDateTime, parseApiError } from '@/lib';
import { reservationsService, showtimesService, ticketsService } from '@/services';

export default function ReservationDetailPage() {
  const params = useParams<{ id: string }>();
  const reservationId = params.id;
  const { isReady, isAuthorized } = useRequireRole();

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [showtimeDetail, setShowtimeDetail] = useState<Showtime | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isReady || !isAuthorized) return;

    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const [resData, ticketsData] = await Promise.all([
          reservationsService.findOne(reservationId),
          ticketsService.findByReservation(reservationId),
        ]);

        let fullShowtime: Showtime | null = null;
        if (resData.showtime?.id) {
          try {
            fullShowtime = await showtimesService.findOne(resData.showtime.id);
          } catch {
            fullShowtime = null;
          }
        }

        if (!cancelled) {
          setReservation(resData);
          setTickets(ticketsData);
          setShowtimeDetail(fullShowtime);
        }
      } catch (err) {
        if (!cancelled) setError(parseApiError(err).message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [isReady, isAuthorized, reservationId]);

  if (!isReady || !isAuthorized || isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" label="Cargando boletas..." />
      </div>
    );
  }

  if (error || !reservation) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Reserva no disponible"
          backHref="/my-reservations"
          backLabel="Volver a mis reservas"
        />
        <AlertBanner variant="error" message={error ?? 'No se encontró la reserva solicitada.'} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Boletas digitales"
        subtitle={`Reserva #${reservation.id}`}
        backHref="/my-reservations"
        backLabel="Volver a mis reservas"
      />

      <Card className="border-emerald-500/30">
        <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FiCheckCircle className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <span className="text-base font-semibold text-[var(--text-primary)]">
                {showtimeDetail?.movie?.title ?? 'Reserva confirmada'}
              </span>
              <Badge variant="success" size="sm">
                {reservation.status}
              </Badge>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              {showtimeDetail?.room?.name ? `${showtimeDetail.room.name} · ` : ''}
              {formatDateTime(reservation.showtime.startTime)}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Total pagado: <strong className="text-amber-400">{formatCurrency(reservation.totalPrice)}</strong> ·{' '}
              {tickets.length} boleta(s)
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {tickets.map((ticket) => (
          <TicketCard
            key={ticket.id}
            ticket={ticket}
            movieTitle={showtimeDetail?.movie?.title}
            roomName={showtimeDetail?.room?.name}
            startTime={reservation.showtime.startTime}
          />
        ))}
      </div>
    </div>
  );
}
