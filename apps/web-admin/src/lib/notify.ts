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

// Avisa al usuario de un fallo (antes solo iba a la consola) y lo deja en el log para depurar.
export function notifyError(kind: 'load' | 'action', error?: unknown) {
  if (error) console.error(error);
  useToastStore.getState().show(i18n.t(`web.admin.errors.${kind}`), 'error');
}

/** Fallo con el motivo que da la API, o el aviso general si no da ninguno. */
export function notifyReason(error: unknown) {
  const message = (error as any)?.response?.data?.message;
  if (typeof message !== 'string') return notifyError('action', error);
  console.error(error);
  notifyMessage(message);
}

export function notifySuccess(message: string) {
  useToastStore.getState().show(message, 'success');
}

export function notifyMessage(message: string) {
  useToastStore.getState().show(message, 'error');
}
