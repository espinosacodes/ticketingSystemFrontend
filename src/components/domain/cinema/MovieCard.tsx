import Link from 'next/link';
import { FiClock, FiFilm, FiArrowRight } from 'react-icons/fi';
import { Badge, Card, getButtonClasses } from '@/components/ui';
import type { Movie } from '@/interfaces';
import { formatDuration, getMovieArtworkTheme } from '@/lib';

export interface MovieCardProps {
  movie: Movie;
}

export function MovieCard({ movie }: MovieCardProps) {
  const artwork = getMovieArtworkTheme(movie.title, movie.genre);

  return (
    <Card interactive className="flex flex-col overflow-hidden">
      <div
        className={`relative flex h-44 flex-col justify-between bg-gradient-to-br p-4 ${artwork.gradient}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${artwork.accentBadge}`}
          >
            {movie.genre}
          </span>
          {movie.rating && (
            <Badge variant="default" size="sm">
              {movie.rating}
            </Badge>
          )}
        </div>

        <div className="flex items-end justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-black/30 text-lg font-bold tracking-wider text-white/90 backdrop-blur-sm">
            {artwork.initials}
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg bg-black/40 px-2.5 py-1 text-xs font-medium text-white/85 backdrop-blur-sm">
            <FiClock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDuration(movie.durationMinutes)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)] line-clamp-1">
          {movie.title}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
          {movie.synopsis}
        </p>

        <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <FiFilm className="h-3.5 w-3.5" aria-hidden="true" />
            Ver funciones
          </span>
          <Link
            href={`/movies/${movie.id}`}
            className={getButtonClasses({ variant: 'primary', size: 'sm' })}
          >
            Ver detalle
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
