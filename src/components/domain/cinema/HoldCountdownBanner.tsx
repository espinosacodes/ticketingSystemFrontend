'use client';

import { FiClock } from 'react-icons/fi';
import { useCountdown } from '@/hooks';
import { formatCountdown } from '@/lib';

export interface HoldCountdownBannerProps {
  expiresAt: string | null;
  onExpire: () => void;
}

export function HoldCountdownBanner({ expiresAt, onExpire }: HoldCountdownBannerProps) {
  const remainingSeconds = useCountdown(expiresAt, onExpire);

  if (!expiresAt) return null;

  const isUrgent = remainingSeconds <= 60;

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
        isUrgent
          ? 'border-rose-500/60 bg-rose-950/50 text-rose-100'
          : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-100',
      ].join(' ')}
    >
      <div className="flex items-center gap-2.5">
        <FiClock
          className={`h-5 w-5 shrink-0 ${isUrgent ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">Asientos bloqueados temporalmente</p>
          <p className="text-xs opacity-85">
            Confirma tu reserva antes de que el temporizador llegue a cero.
          </p>
        </div>
      </div>

      <span className="rounded-lg bg-black/40 px-3 py-1.5 font-mono text-lg font-bold tracking-wider">
        {formatCountdown(remainingSeconds)}
      </span>
    </div>
  );
}
