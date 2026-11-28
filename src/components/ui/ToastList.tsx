'use client';

import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
}

export interface ToastListProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TOAST_STYLES: Record<ToastVariant, { border: string; iconColor: string; Icon: typeof FiInfo }> =
  {
    success: {
      border: 'border-emerald-500/40',
      iconColor: 'text-emerald-400',
      Icon: FiCheckCircle,
    },
    error: {
      border: 'border-rose-500/50',
      iconColor: 'text-rose-400',
      Icon: FiAlertCircle,
    },
    warning: {
      border: 'border-amber-500/40',
      iconColor: 'text-amber-400',
      Icon: FiAlertTriangle,
    },
    info: {
      border: 'border-sky-500/40',
      iconColor: 'text-sky-400',
      Icon: FiInfo,
    },
  };

export function ToastList({ toasts, onDismiss }: ToastListProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notificaciones"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const { border, iconColor, Icon } = TOAST_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-3 rounded-xl border bg-[var(--bg-elevated)]/95 p-3.5 shadow-xl shadow-black/50 backdrop-blur ${border}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
            <div className="min-w-0 flex-1 text-sm">
              {toast.title && (
                <p className="font-semibold text-[var(--text-primary)]">{toast.title}</p>
              )}
              <p className="text-[var(--text-secondary)] break-words">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <FiX className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
