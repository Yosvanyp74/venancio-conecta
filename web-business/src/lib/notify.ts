import i18n from 'i18next';
import { create } from 'zustand';

type ToastKind = 'error' | 'success';

interface ToastState {
  message: string;
  kind: ToastKind;
  show: (message: string, kind?: ToastKind) => void;
  clear: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const useToastStore = create<ToastState>((set) => ({
  message: '',
  kind: 'error',
  show: (message, kind = 'error') => {
    if (timer) clearTimeout(timer);
    set({ message, kind });
    timer = setTimeout(() => set({ message: '' }), 5000);
  },
  clear: () => set({ message: '' }),
}));

// Mensaje del backend si lo hay (p. ej. "Stock insuficiente"), o uno genérico.
export function apiErrorMessage(error: unknown): string | undefined {
  const message = (error as any)?.response?.data?.message;
  if (Array.isArray(message)) return message.join('. ');
  return typeof message === 'string' ? message : undefined;
}

export function notifyError(kind: 'load' | 'action', error?: unknown) {
  if (error) console.error(error);
  const fallback = i18n.t(`marketplace.merchant.errors.${kind}`);
  useToastStore.getState().show((kind === 'action' && apiErrorMessage(error)) || fallback, 'error');
}

export function notifySuccess(message: string) {
  useToastStore.getState().show(message, 'success');
}
