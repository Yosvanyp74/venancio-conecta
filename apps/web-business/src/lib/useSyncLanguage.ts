'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/lib/api/merchant';
import { useBusinessStore } from '@/lib/store/businessStore';

/** Guarda en la cuenta el idioma que se está usando: en él llegan los avisos. Igual que en el móvil. */
export function useSyncLanguage() {
  const { i18n } = useTranslation();
  const language = i18n.language?.startsWith('es') ? 'es' : 'pt';
  const userId = useBusinessStore((s) => s.user?.id);
  const saved = useBusinessStore((s) => s.user?.language);

  useEffect(() => {
    if (!userId || saved === language) return;
    // Si se cambia dos veces seguidas, solo se guarda la última.
    const timer = setTimeout(() => {
      authApi
        .setLanguage(language)
        .then(() => {
          const { user } = useBusinessStore.getState();
          if (user?.id === userId) useBusinessStore.setState({ user: { ...user, language } });
        })
        // Sin aviso en pantalla: la web ya está en el idioma elegido y se reintenta al volver a entrar.
        .catch((error) => console.error('[idioma]', error));
    }, 500);
    return () => clearTimeout(timer);
  }, [userId, saved, language]);
}
