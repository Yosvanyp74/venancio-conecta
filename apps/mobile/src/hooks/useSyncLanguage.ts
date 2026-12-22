import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { usersApi } from '@/api/users';
import { useAuthStore } from '@/store/authStore';

/** Guarda en la cuenta el idioma de la app: el servidor escribe en él los avisos y push. */
export function useSyncLanguage() {
  const { i18n } = useTranslation();
  const language = i18n.language?.startsWith('es') ? 'es' : 'pt';
  const userId = useAuthStore((s) => s.user?.id);
  const saved = useAuthStore((s) => s.user?.language);

  useEffect(() => {
    if (!userId || saved === language) return;
    usersApi
      .updateProfile({ language })
      .then(() => {
        const { user, setUser } = useAuthStore.getState();
        if (user?.id === userId) setUser({ ...user, language });
      })
      // No molesta al usuario: se reintenta al volver a abrir la app.
      .catch((error) => console.warn('No se pudo guardar el idioma en la cuenta', error?.message));
  }, [userId, saved, language]);
}
