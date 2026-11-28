'use client';

import { useEffect, useMemo, useState } from 'react';
import { FiCalendar, FiX } from 'react-icons/fi';
import { ShowtimeCard } from '@/components/domain/cinema';
import { PageHeader } from '@/components/layout';
import {
  AlertBanner,
  Button,
  EmptyState,
  Input,
  Pagination,
  Select,
  Skeleton,
} from '@/components/ui';
import { useCatalogStore } from '@/store';

const PAGE_SIZE = 8;

export default function ShowtimesPage() {
  const showtimes = useCatalogStore((s) => s.showtimes);
  const isLoadingShowtimes = useCatalogStore((s) => s.isLoadingShowtimes);
  const showtimesError = useCatalogStore((s) => s.showtimesError);
  const fetchShowtimes = useCatalogStore((s) => s.fetchShowtimes);

  const movies = useCatalogStore((s) => s.movies);
  const fetchMovies = useCatalogStore((s) => s.fetchMovies);
  const rooms = useCatalogStore((s) => s.rooms);
  const fetchRooms = useCatalogStore((s) => s.fetchRooms);

  const [movieId, setMovieId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    void fetchMovies({ limit: 100, offset: 0 });
    void fetchRooms();
  }, [fetchMovies, fetchRooms]);

  useEffect(() => {
    void fetchShowtimes({
      movieId: movieId || undefined,
      roomId: roomId || undefined,
      fromDate: fromDate || undefined,
      toDate: toDate ? `${toDate}T23:59:59` : undefined,
    });
  }, [fetchShowtimes, movieId, roomId, fromDate, toDate]);

  const paginatedShowtimes = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return showtimes.slice(start, start + PAGE_SIZE);
  }, [showtimes, page]);

  const hasFilters = Boolean(movieId || roomId || fromDate || toDate);

  const handleClear = () => {
    setMovieId('');
    setRoomId('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cartelera de funciones"
        subtitle="Filtra por película, sala o rango de fechas para elegir tu horario ideal."
      />

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <Select
          label="Película"
          placeholder="Todas las películas"
          value={movieId}
          onChange={(e) => {
            setMovieId(e.target.value);
            setPage(1);
          }}
          options={movies.map((m) => ({ value: m.id, label: m.title }))}
        />
        <Select
          label="Sala"
          placeholder="Todas las salas"
          value={roomId}
          onChange={(e) => {
            setRoomId(e.target.value);
            setPage(1);
          }}
          options={rooms.map((r) => ({ value: r.id, label: r.name }))}
        />
        <Input
          label="Desde"
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
        />
        <Input
          label="Hasta"
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
        />
        <div>
          <Button
            variant="secondary"
            fullWidth
            disabled={!hasFilters}
            onClick={handleClear}
            leftIcon={<FiX className="h-4 w-4" />}
          >
            Limpiar filtros
          </Button>
        </div>
      </div>

      {showtimesError && <AlertBanner variant="error" message={showtimesError} />}

      {isLoadingShowtimes ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : paginatedShowtimes.length === 0 ? (
        <EmptyState
          icon={<FiCalendar className="h-6 w-6" />}
          title="No hay funciones con estos filtros"
          description="Ajusta la película, sala o fechas para explorar otras proyecciones."
          action={
            hasFilters && (
              <Button variant="secondary" onClick={handleClear}>
                Mostrar todas las funciones
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {paginatedShowtimes.map((showtime) => (
              <ShowtimeCard key={showtime.id} showtime={showtime} />
            ))}
          </div>

          <Pagination
            currentPage={page}
            totalItems={showtimes.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
