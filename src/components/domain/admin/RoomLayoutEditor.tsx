'use client';

import { useMemo } from 'react';
import { FiStar } from 'react-icons/fi';
import { Badge } from '@/components/ui';
import { SEAT_TYPES, type SeatLayoutInput } from '@/interfaces';
import { formatRowLetter } from '@/lib';

export interface RoomLayoutEditorProps {
  rows: number;
  columns: number;
  vipKeys: string[];
  onChangeVipKeys: (nextVipKeys: string[]) => void;
}

export function seatPositionKey(row: number, column: number): string {
  return `${row}-${column}`;
}

export function vipKeysToSpecialSeats(
  vipKeys: string[],
  maxRows: number,
  maxColumns: number,
): SeatLayoutInput[] {
  const result: SeatLayoutInput[] = [];
  for (const key of vipKeys) {
    const [rStr, cStr] = key.split('-');
    const row = Number(rStr);
    const column = Number(cStr);
    if (
      Number.isInteger(row) &&
      Number.isInteger(column) &&
      row >= 1 &&
      row <= maxRows &&
      column >= 1 &&
      column <= maxColumns
    ) {
      result.push({ row, column, type: SEAT_TYPES.VIP });
    }
  }
  return result;
}

export function RoomLayoutEditor({
  rows,
  columns,
  vipKeys,
  onChangeVipKeys,
}: RoomLayoutEditorProps) {
  const safeRows = Math.min(Math.max(0, rows), 50);
  const safeCols = Math.min(Math.max(0, columns), 50);
  const vipSet = useMemo(() => new Set(vipKeys), [vipKeys]);

  const toggleSeat = (row: number, col: number) => {
    const key = seatPositionKey(row, col);
    if (vipSet.has(key)) {
      onChangeVipKeys(vipKeys.filter((k) => k !== key));
    } else {
      onChangeVipKeys([...vipKeys, key]);
    }
  };

  const toggleWholeRow = (row: number) => {
    const rowKeys = Array.from({ length: safeCols }, (_, idx) => seatPositionKey(row, idx + 1));
    const allVip = rowKeys.every((k) => vipSet.has(k));
    if (allVip) {
      const removeSet = new Set(rowKeys);
      onChangeVipKeys(vipKeys.filter((k) => !removeSet.has(k)));
    } else {
      const merged = new Set([...vipKeys, ...rowKeys]);
      onChangeVipKeys(Array.from(merged));
    }
  };

  if (safeRows < 1 || safeCols < 1) {
    return (
      <p className="text-xs text-[var(--text-muted)]">
        Define filas y columnas válidas (1–50) para diseñar la distribución de asientos VIP.
      </p>
    );
  }

  const validVipCount = vipKeysToSpecialSeats(vipKeys, safeRows, safeCols).length;

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            Diseñador de asientos VIP (haz clic en un asiento o en la letra de fila)
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Capacidad total: {safeRows * safeCols} asientos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="gold" size="sm">
            <FiStar className="h-3 w-3" aria-hidden="true" />
            VIP: {validVipCount}
          </Badge>
          {validVipCount > 0 && (
            <button
              type="button"
              onClick={() => onChangeVipKeys([])}
              className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              Limpiar VIP
            </button>
          )}
        </div>
      </div>

      {safeRows > 20 || safeCols > 20 ? (
        <p className="text-xs text-amber-300">
          La cuadrícula es muy grande ({safeRows}×{safeCols}); desplázate horizontal o verticalmente
          para marcar asientos VIP.
        </p>
      ) : null}

      <div className="max-h-64 overflow-auto pb-2">
        <div className="inline-flex flex-col gap-1.5">
          {Array.from({ length: safeRows }, (_, rIdx) => {
            const row = rIdx + 1;
            const letter = formatRowLetter(row);
            return (
              <div key={row} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleWholeRow(row)}
                  title={`Alternar fila ${letter} como VIP`}
                  className="w-7 rounded bg-[var(--bg-elevated)] py-1 font-mono text-[11px] font-semibold text-[var(--text-secondary)] hover:bg-amber-500/20 hover:text-amber-300 cursor-pointer"
                >
                  {letter}
                </button>
                {Array.from({ length: safeCols }, (_, cIdx) => {
                  const col = cIdx + 1;
                  const key = seatPositionKey(row, col);
                  const isVip = vipSet.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleSeat(row, col)}
                      title={`${letter}${col} (${isVip ? 'VIP' : 'NORMAL'})`}
                      className={[
                        'h-7 w-7 rounded border text-[10px] font-semibold transition-colors cursor-pointer',
                        isVip
                          ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:border-[var(--border-strong)]',
                      ].join(' ')}
                    >
                      {col}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
