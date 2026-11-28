'use client';

import { useEffect, useMemo, useState } from 'react';
import { FiCalendar, FiDollarSign, FiRefreshCw, FiTrendingUp, FiUsers } from 'react-icons/fi';
import { PageHeader } from '@/components/layout';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  DataTable,
  Pagination,
  type DataTableColumn,
} from '@/components/ui';
import type { ShowtimeOccupancyReport } from '@/interfaces';
import { formatCurrency, formatDateTime, parseApiError } from '@/lib';
import { reservationsService, showtimesService } from '@/services';

const PAGE_SIZE = 8;

export default function AdminDashboardPage() {
  const [reports, setReports] = useState<ShowtimeOccupancyReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadReports() {
      try {
        const [showtimes, reservations] = await Promise.all([
          showtimesService.findAll(),
          reservationsService.findAll(),
        ]);

        const seatMaps = await Promise.allSettled(
          showtimes.map((s) => showtimesService.getSeatMap(s.id)),
        );

        const revenueByShowtime = new Map<string, { count: number; revenue: number }>();
        for (const res of reservations) {
          if (res.status !== 'CONFIRMED' || !res.showtime?.id) continue;
          const prev = revenueByShowtime.get(res.showtime.id) ?? { count: 0, revenue: 0 };
          revenueByShowtime.set(res.showtime.id, {
            count: prev.count + 1,
            revenue: prev.revenue + Number(res.totalPrice || 0),
          });
        }

        const rows: ShowtimeOccupancyReport[] = showtimes.map((showtime, idx) => {
          const mapResult = seatMaps[idx];
          const seatMap = mapResult && mapResult.status === 'fulfilled' ? mapResult.value : null;
          const totalSeats = seatMap?.totalSeats ?? showtime.room?.capacity ?? 0;
          const occupiedSeats = seatMap?.occupiedSeats ?? 0;
          const heldSeats = seatMap?.heldSeats ?? 0;
          const availableSeats = seatMap?.availableSeats ?? Math.max(0, totalSeats - occupiedSeats);
          const occupancyRate = totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0;

          const sales = revenueByShowtime.get(showtime.id) ?? { count: 0, revenue: 0 };

          return {
            showtimeId: showtime.id,
            movieTitle: showtime.movie?.title ?? '—',
            roomName: showtime.room?.name ?? '—',
            startTime: showtime.startTime,
            ticketPrice: Number(showtime.price || 0),
            totalSeats,
            availableSeats,
            heldSeats,
            occupiedSeats,
            occupancyRate,
            confirmedReservations: sales.count,
            totalRevenue: sales.revenue,
          };
        });

        if (!cancelled) {
          setReports(rows);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(parseApiError(err).message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadReports();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const kpis = useMemo(() => {
    const totalShowtimes = reports.length;
    const totalSold = reports.reduce((acc, r) => acc + r.occupiedSeats, 0);
    const totalCapacity = reports.reduce((acc, r) => acc + r.totalSeats, 0);
    const totalRevenue = reports.reduce((acc, r) => acc + r.totalRevenue, 0);
    const avgOccupancy = totalCapacity > 0 ? Math.round((totalSold / totalCapacity) * 100) : 0;
    return { totalShowtimes, totalSold, avgOccupancy, totalRevenue };
  }, [reports]);

  const paginatedReports = reports.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: DataTableColumn<ShowtimeOccupancyReport>[] = [
    {
      key: 'movie',
      header: 'Película / Sala',
      render: (row) => (
        <div>
          <p className="font-medium text-[var(--text-primary)]">{row.movieTitle}</p>
          <p className="text-xs text-[var(--text-muted)]">{row.roomName}</p>
        </div>
      ),
    },
    {
      key: 'startTime',
      header: 'Fecha y hora',
      render: (row) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {formatDateTime(row.startTime)}
        </span>
      ),
    },
    {
      key: 'seats',
      header: 'Vendidos / Disp.',
      render: (row) => (
        <div className="flex items-center gap-1.5 text-xs">
          <Badge variant="brand" size="sm">
            {row.occupiedSeats} vendidos
          </Badge>
          <Badge variant="success" size="sm">
            {row.availableSeats} disp.
          </Badge>
        </div>
      ),
    },
    {
      key: 'occupancy',
      header: 'Ocupación',
      render: (row) => (
        <div className="min-w-[110px] space-y-1">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-[var(--text-primary)]">{row.occupancyRate}%</span>
            <span className="text-[var(--text-muted)]">{row.totalSeats} total</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-primary)]">
            <div
              className="h-full rounded-full bg-amber-400"
              style={{ width: `${row.occupancyRate}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'revenue',
      header: 'Ingresos',
      headerClassName: 'text-right',
      className: 'text-right font-semibold text-emerald-400',
      render: (row) => formatCurrency(row.totalRevenue),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reporte de ocupación y ventas (RF15)"
        subtitle="Resumen en tiempo real de sillas vendidas, disponibilidad e ingresos por función."
        actions={
          <Button
            variant="secondary"
            size="sm"
            isLoading={isLoading}
            onClick={() => {
              setIsLoading(true);
              setRefreshTick((t) => t + 1);
            }}
            leftIcon={<FiRefreshCw className="h-4 w-4" />}
          >
            Actualizar reporte
          </Button>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Funciones</p>
              <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {kpis.totalShowtimes}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <FiCalendar className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Boletas vendidas
              </p>
              <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{kpis.totalSold}</p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <FiUsers className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Ocupación global
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-400">{kpis.avgOccupancy}%</p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <FiTrendingUp className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Ingresos totales
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-400">
                {formatCurrency(kpis.totalRevenue)}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <FiDollarSign className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>
      </div>

      <DataTable
        columns={columns}
        data={paginatedReports}
        getRowKey={(r) => r.showtimeId}
        isLoading={isLoading}
        emptyTitle="Sin funciones registradas"
        emptyDescription="Crea películas, salas y funciones para comenzar a visualizar reportes de ocupación y ventas."
      />

      <Pagination
        currentPage={page}
        totalItems={reports.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
