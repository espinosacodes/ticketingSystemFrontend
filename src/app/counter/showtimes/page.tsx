'use client';

import { useEffect, useState } from 'react';
import { FiEye, FiRefreshCw } from 'react-icons/fi';
import { SeatMapGrid } from '@/components/domain/cinema';
import { PageHeader } from '@/components/layout';
import {
  AlertBanner,
  Badge,
  Button,
  DataTable,
  Modal,
  Pagination,
  Spinner,
  type DataTableColumn,
} from '@/components/ui';
import type { Showtime, ShowtimeSeatMap } from '@/interfaces';
import { formatDateTime, parseApiError } from '@/lib';
import { showtimesService } from '@/services';

interface ShowtimeOccupancyRow {
  showtime: Showtime;
  seatMap: ShowtimeSeatMap | null;
}

const PAGE_SIZE = 8;

export default function CounterShowtimesPage() {
  const [rows, setRows] = useState<ShowtimeOccupancyRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);

  const [selectedMap, setSelectedMap] = useState<ShowtimeSeatMap | null>(null);
  const [isLoadingModal, setIsLoadingModal] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchAll() {
      try {
        const showtimes = await showtimesService.findAll();
        const seatMaps = await Promise.allSettled(
          showtimes.map((s) => showtimesService.getSeatMap(s.id)),
        );
        const combined: ShowtimeOccupancyRow[] = showtimes.map((showtime, idx) => {
          const res = seatMaps[idx];
          return {
            showtime,
            seatMap: res && res.status === 'fulfilled' ? res.value : null,
          };
        });
        if (!cancelled) {
          setRows(combined);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err).message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchAll();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const handleRefresh = () => {
    setIsLoading(true);
    setRefreshTick((t) => t + 1);
  };

  const handleOpenSeatMap = async (showtimeId: string) => {
    setIsLoadingModal(true);
    try {
      const freshMap = await showtimesService.getSeatMap(showtimeId);
      setSelectedMap(freshMap);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setIsLoadingModal(false);
    }
  };

  const paginatedRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: DataTableColumn<ShowtimeOccupancyRow>[] = [
    {
      key: 'movie',
      header: 'Película',
      render: ({ showtime }) => (
        <div>
          <p className="font-medium text-[var(--text-primary)]">{showtime.movie?.title ?? '—'}</p>
          <p className="text-xs text-[var(--text-muted)]">{showtime.movie?.genre}</p>
        </div>
      ),
    },
    {
      key: 'room',
      header: 'Sala',
      render: ({ showtime }) => <span>{showtime.room?.name ?? '—'}</span>,
    },
    {
      key: 'startTime',
      header: 'Horario',
      render: ({ showtime }) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {formatDateTime(showtime.startTime)}
        </span>
      ),
    },
    {
      key: 'occupancy',
      header: 'Ocupación en vivo',
      render: ({ seatMap }) => {
        if (!seatMap) return <span className="text-xs text-[var(--text-muted)]">N/D</span>;
        const pct =
          seatMap.totalSeats > 0
            ? Math.round((seatMap.occupiedSeats / seatMap.totalSeats) * 100)
            : 0;
        return (
          <div className="min-w-[140px] space-y-1">
            <div className="flex justify-between text-xs">
              <span>
                {seatMap.occupiedSeats}/{seatMap.totalSeats} vendidos
              </span>
              <span className="font-semibold text-amber-400">{pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-primary)]">
              <div
                className="h-full rounded-full bg-rose-500 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'holds',
      header: 'Bloqueados',
      render: ({ seatMap }) => (
        <Badge variant={seatMap && seatMap.heldSeats > 0 ? 'warning' : 'muted'} size="sm">
          {seatMap?.heldSeats ?? 0}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Mapa',
      headerClassName: 'text-right',
      className: 'text-right',
      render: ({ showtime }) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void handleOpenSeatMap(showtime.id)}
          leftIcon={<FiEye className="h-3.5 w-3.5" />}
        >
          Ver sala
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estado de funciones"
        subtitle="Monitorea en vivo la ocupación y disponibilidad de cada sala."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            isLoading={isLoading}
            leftIcon={<FiRefreshCw className="h-4 w-4" />}
          >
            Actualizar
          </Button>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}

      <DataTable
        columns={columns}
        data={paginatedRows}
        getRowKey={(r) => r.showtime.id}
        isLoading={isLoading}
        emptyTitle="No hay funciones programadas"
        emptyDescription="Cuando el administrador cree funciones aparecerán en este monitor."
      />

      <Pagination
        currentPage={page}
        totalItems={rows.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      <Modal
        isOpen={Boolean(selectedMap) || isLoadingModal}
        onClose={() => setSelectedMap(null)}
        title={selectedMap ? `${selectedMap.movieTitle} — ${selectedMap.roomName}` : 'Cargando sala'}
        description={selectedMap ? formatDateTime(selectedMap.startTime) : undefined}
        size="xl"
      >
        {isLoadingModal || !selectedMap ? (
          <div className="flex justify-center py-10">
            <Spinner size="lg" />
          </div>
        ) : (
          <SeatMapGrid seats={selectedMap.seats} selectedSeatIds={[]} readOnly />
        )}
      </Modal>
    </div>
  );
}
