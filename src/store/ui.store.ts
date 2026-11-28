import { create } from 'zustand';
import type { ToastItem, ToastVariant } from '@/components/ui';

interface AddToastInput {
  variant: ToastVariant;
  message: string;
  title?: string;
  durationMs?: number;
}

interface UiState {
  toasts: ToastItem[];
  addToast: (input: AddToastInput) => string;
  success: (message: string, title?: string) => string;
  error: (message: string, title?: string) => string;
  warning: (message: string, title?: string) => string;
  info: (message: string, title?: string) => string;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
}

const DEFAULT_DURATION_MS = 4500;
const toastTimers = new Map<string, ReturnType<typeof setTimeout>>();

function generateToastId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useUiStore = create<UiState>((set, get) => ({
  toasts: [],

  addToast: ({ variant, message, title, durationMs = DEFAULT_DURATION_MS }) => {
    const id = generateToastId();
    const item: ToastItem = { id, variant, message, title };

    set((state) => ({
      toasts: [...state.toasts.slice(-4), item],
    }));

    if (durationMs > 0) {
      const timer = setTimeout(() => {
        get().dismissToast(id);
      }, durationMs);
      toastTimers.set(id, timer);
    }

    return id;
  },

  success: (message, title) => get().addToast({ variant: 'success', message, title }),
  error: (message, title) =>
    get().addToast({ variant: 'error', message, title, durationMs: 6000 }),
  warning: (message, title) => get().addToast({ variant: 'warning', message, title }),
  info: (message, title) => get().addToast({ variant: 'info', message, title }),

  dismissToast: (id) => {
    const timer = toastTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimers.delete(id);
    }
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  clearToasts: () => {
    for (const timer of toastTimers.values()) {
      clearTimeout(timer);
    }
    toastTimers.clear();
    set({ toasts: [] });
  },
}));
