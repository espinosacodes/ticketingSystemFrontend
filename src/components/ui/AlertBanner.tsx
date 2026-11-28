'use client';

import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';

export type AlertVariant = 'error' | 'success' | 'warning' | 'info';

export interface AlertBannerProps {
  variant?: AlertVariant;
  title?: string;
  message: string | string[];
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_CONFIG: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: typeof FiInfo }
> = {
  error: {
    container: 'bg-rose-950/50 border-rose-500/40 text-rose-100',
    iconColor: 'text-rose-400',
    Icon: FiAlertCircle,
  },
  success: {
    container: 'bg-emerald-950/50 border-emerald-500/40 text-emerald-100',
    iconColor: 'text-emerald-400',
    Icon: FiCheckCircle,
  },
  warning: {
    container: 'bg-amber-950/50 border-amber-500/40 text-amber-100',
    iconColor: 'text-amber-400',
    Icon: FiAlertTriangle,
  },
  info: {
    container: 'bg-sky-950/50 border-sky-500/40 text-sky-100',
    iconColor: 'text-sky-400',
    Icon: FiInfo,
  },
};

export function AlertBanner({
  variant = 'error',
  title,
  message,
  onDismiss,
  className = '',
}: AlertBannerProps) {
  const { container, iconColor, Icon } = VARIANT_CONFIG[variant];
  const messages = Array.isArray(message) ? message : [message];

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${container} ${className}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {messages.length === 1 ? (
          <p className="leading-relaxed opacity-95">{messages[0]}</p>
        ) : (
          <ul className="list-disc space-y-0.5 pl-4 opacity-95">
            {messages.map((item, idx) => (
              <li key={`${idx}-${item}`}>{item}</li>
            ))}
          </ul>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar mensaje"
          className="rounded p-1 opacity-75 hover:opacity-100 cursor-pointer"
        >
          <FiX className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
