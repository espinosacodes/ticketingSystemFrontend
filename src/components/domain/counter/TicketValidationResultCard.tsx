import { FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { Badge, Card, CardContent } from '@/components/ui';
import type { TicketValidationResult } from '@/interfaces';
import { formatDateTime, formatSeatLabel } from '@/lib';

export interface CheckInOutcome {
  status: 'GRANTED' | 'DENIED';
  code: string;
  timestamp: string;
  result?: TicketValidationResult;
  errorStatusCode?: number;
  errorMessage?: string;
}

export interface TicketValidationResultCardProps {
  outcome: CheckInOutcome;
}

export function TicketValidationResultCard({ outcome }: TicketValidationResultCardProps) {
  if (outcome.status === 'GRANTED' && outcome.result) {
    const { result } = outcome;
    const seatLabel = formatSeatLabel(result.seat.row, result.seat.column);

    return (
      <Card className="border-emerald-500/60 bg-emerald-950/30">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
              <FiCheckCircle className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-emerald-300">ACCESO PERMITIDO</h3>
                <Badge variant="success" size="md">
                  Asiento {seatLabel}
                </Badge>
              </div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {result.showtime.movie} · {result.showtime.room}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Función: {formatDateTime(result.showtime.startTime)} · Validado:{' '}
                {formatDateTime(result.usedAt)}
              </p>
            </div>
          </div>

          <code className="rounded-lg border border-emerald-500/30 bg-black/30 px-3 py-1.5 font-mono text-xs text-emerald-200">
            {result.ticketCode.slice(0, 13)}…
          </code>
        </CardContent>
      </Card>
    );
  }

  const isAlreadyUsed = outcome.errorStatusCode === 409;

  return (
    <Card
      className={
        isAlreadyUsed
          ? 'border-amber-500/60 bg-amber-950/30'
          : 'border-rose-500/60 bg-rose-950/30'
      }
    >
      <CardContent className="flex items-start gap-3.5 p-5">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
            isAlreadyUsed ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
          }`}
        >
          <FiXCircle className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`text-lg font-bold ${
                isAlreadyUsed ? 'text-amber-300' : 'text-rose-300'
              }`}
            >
              {isAlreadyUsed ? 'BOLETA YA UTILIZADA' : 'ACCESO DENEGADO'}
            </h3>
            {outcome.errorStatusCode && (
              <Badge variant={isAlreadyUsed ? 'warning' : 'danger'} size="sm">
                HTTP {outcome.errorStatusCode}
              </Badge>
            )}
          </div>
          <p className="text-sm text-[var(--text-primary)]">{outcome.errorMessage}</p>
          <p className="font-mono text-xs text-[var(--text-muted)]">Código: {outcome.code}</p>
        </div>
      </CardContent>
    </Card>
  );
}
