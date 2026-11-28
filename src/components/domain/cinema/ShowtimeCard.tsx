'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FiArrowRight, FiCalendar, FiClock, FiMapPin } from 'react-icons/fi';
import { Badge, Card, CardContent, getButtonClasses } from '@/components/ui';
import type { Showtime } from '@/interfaces';
import { formatCurrency, formatDate, formatTime } from '@/lib';

export interface ShowtimeCardProps {
  showtime: Showtime;
  showMovieTitle?: boolean;
}

export function ShowtimeCard({ showtime, showMovieTitle = true }: ShowtimeCardProps) {
  const [renderedAt] = useState(() => Date.now());
  const isPast = new Date(showtime.startTime).getTime() <= renderedAt;

  return (
    <Card interactive={!isPast} className={isPast ? 'opacity-70' : ''}>
      <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          {showMovieTitle && showtime.movie && (
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {showtime.movie.title}
              </h3>
              <Badge variant="brand" size="sm">
                {showtime.movie.genre}
              </Badge>
              {isPast && (
                <Badge variant="muted" size="sm">
                  Iniciada / Finalizada
                </Badge>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <FiCalendar className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
              {formatDate(showtime.startTime)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FiClock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              {formatTime(showtime.startTime)}
            </span>
            {showtime.room && (
              <span className="inline-flex items-center gap-1.5">
                <FiMapPin className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                {showtime.room.name} ({showtime.room.capacity} sillas)
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Boleta desde
            </p>
            <p className="text-lg font-bold text-amber-400">{formatCurrency(showtime.price)}</p>
          </div>
          <Link
            href={`/showtimes/${showtime.id}`}
            className={getButtonClasses({
              variant: isPast ? 'secondary' : 'primary',
              size: 'sm',
            })}
          >
            {isPast ? 'Ver sala' : 'Elegir asientos'}
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
