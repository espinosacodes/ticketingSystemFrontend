'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiCalendar, FiFilm, FiSearch, FiX } from 'react-icons/fi';
import { MovieCard } from '@/components/domain/cinema';
import {
  AlertBanner,
  Button,
  EmptyState,
  Input,
  Pagination,
  Select,
  SkeletonCard,
  getButtonClasses,
} from '@/components/ui';
import { useDebounce } from '@/hooks';
import { useCatalogStore } from '@/store';

const PAGE_SIZE = 9;

const GENRE_OPTIONS = [
  { value: 'Sci-Fi', label: 'Sci-Fi' },
  { value: 'Acción', label: 'Acción' },
  { value: 'Drama', label: 'Drama' },
  { value: 'Comedia', label: 'Comedia' },
  { value: 'Terror', label: 'Terror' },
  { value: 'Animación', label: 'Animación' },
  { value: 'Suspenso', label: 'Suspenso' },
];

export default function HomePage() {
  const movies = useCatalogStore((s) => s.movies);
  const moviesTotal = useCatalogStore((s) => s.moviesTotal);
  const isLoadingMovies = useCatalogStore((s) => s.isLoadingMovies);
  const moviesError = useCatalogStore((s) => s.moviesError);
  const fetchMovies = useCatalogStore((s) => s.fetchMovies);

  const [titleQuery, setTitleQuery] = useState('');
  const [genre, setGenre] = useState('');
  const [page, setPage] = useState(1);

  const debouncedTitle = useDebounce(titleQuery, 350);

  useEffect(() => {
    void fetchMovies({
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      title: debouncedTitle || undefined,
      genre: genre || undefined,
    });
  }, [fetchMovies, page, debouncedTitle, genre]);

  const handleClearFilters = () => {
    setTitleQuery('');
    setGenre('');
    setPage(1);
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-rose-950/60 via-[var(--bg-secondary)] to-amber-950/30 p-6 sm:p-10">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
            <FiFilm className="h-3.5 w-3.5" aria-hidden="true" />
            Cartelera en vivo · Reserva sin sobreventa
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Elige tu película, aparta tus asientos y recibe tu boleta digital al instante
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Consulta el mapa de sala en tiempo real con asientos normales y VIP, bloquea tus puestos
            durante 5 minutos y confirma tu entrada con código QR único.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/showtimes"
              className={getButtonClasses({ variant: 'primary', size: 'md' })}
            >
              <FiCalendar className="h-4 w-4" aria-hidden="true" />
              Explorar horarios y funciones
            </Link>
          </div>
        </div>
      </section>

      {/* Catalog filters */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Buscar película"
              placeholder="Ej. Inception, Interstellar..."
              value={titleQuery}
              onChange={(e) => {
                setTitleQuery(e.target.value);
                setPage(1);
              }}
              leftIcon={<FiSearch className="h-4 w-4" />}
            />
          </div>
          <div className="w-full sm:w-52">
            <Select
              label="Género"
              placeholder="Todos los géneros"
              options={GENRE_OPTIONS}
              value={genre}
              onChange={(e) => {
                setGenre(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {(titleQuery || genre) && (
            <Button
              variant="secondary"
              onClick={handleClearFilters}
              leftIcon={<FiX className="h-4 w-4" />}
            >
              Limpiar
            </Button>
          )}
        </div>

        {moviesError && <AlertBanner variant="error" message={moviesError} />}

        {isLoadingMovies ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <EmptyState
            icon={<FiFilm className="h-6 w-6" />}
            title="No encontramos películas"
            description="Prueba con otro título o limpia los filtros para ver todo el catálogo disponible."
            action={
              (titleQuery || genre) && (
                <Button variant="secondary" onClick={handleClearFilters}>
                  Ver todas las películas
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {movies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>

            <Pagination
              currentPage={page}
              totalItems={moviesTotal}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
