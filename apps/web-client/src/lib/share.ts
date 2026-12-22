import i18n from 'i18next';
import { notifyError, notifySuccess } from '@/lib/notify';

/** Comparte la página actual: menú del sistema si lo hay (teléfonos) o copia el enlace. */
export async function sharePage(title: string) {
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    notifySuccess(i18n.t('web.common.linkCopied'));
  } catch (error) {
    // Cerrar el menú de compartir no es un fallo.
    if ((error as Error).name !== 'AbortError') notifyError('action', error);
  }
}
