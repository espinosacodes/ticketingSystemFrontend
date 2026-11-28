'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { FiCalendar, FiClock, FiFilm } from 'react-icons/fi';
import { ShowtimeCard } from '@/components/domain/cinema';
import { PageHeader } from '@/components/layout';
import { AlertBanner, Badge, Card, CardContent, EmptyState, Spinner } from '@/components/ui';
import type { Movie, Showtime } from '@/interfaces';
import { formatDuration, getMovieArtworkTheme, parseApiError } from '@/lib';
import { moviesService, showtimesService } from '@/services';

export default function MovieDetailPage() {
  const params = useParams<{ id: string }>();
  const movieId = params.id;

  const [movie, setMovie] = useState<Movie | null>(null);
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const [movieData, showtimeData] = await Promise.all([
          moviesService.findOne(movieId),
          showtimesService.findAll({ movieId }),
        ]);
        if (!cancelled) {
          setMovie(movieData);
          setShowtimes(showtimeData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err).message);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [movieId]);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" label="Cargando película..." />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="space-y-4">
        <PageHeader title="Película no disponible" backHref="/" backLabel="Volver a cartelera" />
        <AlertBanner variant="error" message={error ?? 'No se encontró la película solicitada.'} />
      </div>
    );
  }

  const artwork = getMovieArtworkTheme(movie.title, movie.genre);

  return (
    <div className="space-y-8">
      <PageHeader title={movie.title} backHref="/" backLabel="Volver a cartelera" />

      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3">
          <div
            className={`flex min-h-56 flex-col justify-between bg-gradient-to-br p-6 ${artwork.gradient}`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${artwork.accentBadge}`}
              >
                {movie.genre}
              </span>
              {movie.rating && <Badge size="md">{movie.rating}</Badge>}
            </div>
            <div className="text-4xl font-black tracking-widest text-white/80">
              {artwork.initials}
            </div>
          </div>

          <CardContent className="md:col-span-2 space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <FiClock className="h-4 w-4 text-amber-400" aria-hidden="true" />
                Duración: <strong className="text-[var(--text-primary)]">{formatDuration(movie.durationMinutes)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FiFilm className="h-4 w-4 text-rose-400" aria-hidden="true" />
                Clasificación: <strong className="text-[var(--text-primary)]">{movie.rating ?? 'TP'}</strong>
              </span>
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Sinopsis
              </h2>
              <p className="mt-2 leading-relaxed text-[var(--text-secondary)]">{movie.synopsis}</p>
            </div>
          </CardContent>
        </div>
      </Card>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <FiCalendar className="h-5 w-5 text-rose-400" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Funciones programadas ({showtimes.length})
          </h2>
        </div>

        {showtimes.length === 0 ? (
          <EmptyState
            icon={<FiCalendar className="h-6 w-6" />}
            title="Sin funciones programadas"
            description="Aún no hay horarios disponibles para esta película. Vuelve pronto."
          />
        ) : (
          <div className="space-y-3">
            {showtimes.map((showtime) => (
              <ShowtimeCard key={showtime.id} showtime={showtime} showMovieTitle={false} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
