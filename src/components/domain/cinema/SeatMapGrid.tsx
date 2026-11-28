'use client';

import { useMemo } from 'react';
import { FiStar } from 'react-icons/fi';
import type { ShowtimeSeat } from '@/interfaces';
import { formatRowLetter, formatSeatLabel } from '@/lib';

export interface SeatMapGridProps {
  seats: ShowtimeSeat[];
  selectedSeatIds: string[];
  onToggleSeat?: (seat: ShowtimeSeat) => void;
  readOnly?: boolean;
}

export function SeatMapGrid({
  seats,
  selectedSeatIds,
  onToggleSeat,
  readOnly = false,
}: SeatMapGridProps) {
  const rows = useMemo(() => {
    const grouped = new Map<number, ShowtimeSeat[]>();
    for (const seat of seats) {
      const list = grouped.get(seat.row) ?? [];
      list.push(seat);
      grouped.set(seat.row, list);
    }

    return Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([rowNumber, rowSeats]) => ({
        rowNumber,
        rowLetter: formatRowLetter(rowNumber),
        seats: rowSeats.slice().sort((a, b) => a.column - b.column),
      }));
  }, [seats]);

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);

  const getSeatButtonClasses = (seat: ShowtimeSeat, isSelected: boolean): string => {
    if (seat.status === 'OCCUPIED') {
      return 'bg-slate-800/80 border-slate-700/60 text-slate-600 cursor-not-allowed';
    }
    if (seat.status === 'HELD') {
      if (seat.isHeldByMe) {
        return 'bg-emerald-500/25 border-emerald-400 text-emerald-200 ring-1 ring-emerald-400/50 cursor-default';
      }
      return 'bg-amber-500/15 border-amber-500/40 text-amber-300/60 cursor-not-allowed';
    }
    if (isSelected) {
      return 'bg-rose-600 border-rose-400 text-white shadow-md shadow-rose-950/60 scale-105 cursor-pointer';
    }
    if (seat.type === 'VIP') {
      return 'bg-amber-500/10 border-amber-400/60 text-amber-200 hover:bg-amber-500/25 hover:border-amber-300 cursor-pointer';
    }
    return 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-rose-500/20 hover:border-rose-400 cursor-pointer';
  };

  return (
    <div className="space-y-6">
      {/* Cinema screen visual */}
      <div className="flex flex-col items-center">
        <div className="h-2 w-full max-w-xl rounded-full bg-gradient-to-r from-transparent via-rose-400/80 to-transparent shadow-[0_6px_24px_rgba(244,63,94,0.45)]" />
        <span className="mt-2 text-[11px] font-semibold uppercase tracking-[0.35em] text-[var(--text-muted)]">
          Pantalla
        </span>
      </div>

      {/* Auditorium grid */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto inline-flex min-w-full flex-col items-center gap-2">
          {rows.map(({ rowNumber, rowLetter, seats: rowSeats }) => (
            <div key={rowNumber} className="flex items-center gap-2">
              <span className="w-6 text-right font-mono text-xs font-semibold text-[var(--text-muted)]">
                {rowLetter}
              </span>

              <div className="flex items-center gap-1.5">
                {rowSeats.map((seat) => {
                  const isSelected = selectedSet.has(seat.id);
                  const isClickable = !readOnly && seat.status === 'AVAILABLE' && Boolean(onToggleSeat);
                  const label = formatSeatLabel(seat.row, seat.column);

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={!isClickable}
                      onClick={() => isClickable && onToggleSeat?.(seat)}
                      aria-label={`Asiento ${label} (${seat.type}) - ${seat.status}`}
                      aria-pressed={isSelected}
                      title={`${label} · ${seat.type === 'VIP' ? 'VIP' : 'Normal'} · ${seat.status}`}
                      className={[
                        'relative flex h-9 w-9 flex-col items-center justify-center rounded-t-lg rounded-b-md border text-[11px] font-semibold transition-all duration-150',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400',
                        getSeatButtonClasses(seat, isSelected),
                      ].join(' ')}
                    >
                      <span>{seat.column}</span>
                      {seat.type === 'VIP' && seat.status !== 'OCCUPIED' && (
                        <FiStar
                          aria-hidden="true"
                          className="absolute -top-1 -right-1 h-2.5 w-2.5 text-amber-400 fill-amber-400"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <span className="w-6 text-left font-mono text-xs font-semibold text-[var(--text-muted)]">
                {rowLetter}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)]" />
          Disponible
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-amber-400/70 bg-amber-500/15" />
          VIP disponible
        </span>
        {!readOnly && (
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 rounded border border-rose-400 bg-rose-600" />
            Seleccionado
          </span>
        )}
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-emerald-400 bg-emerald-500/25" />
          Mi bloqueo
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-amber-500/40 bg-amber-500/15" />
          Bloqueado (otro)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-slate-700 bg-slate-800" />
          Ocupado
        </span>
      </div>
    </div>
  );
}
