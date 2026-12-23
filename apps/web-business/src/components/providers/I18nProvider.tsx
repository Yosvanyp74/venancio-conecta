'use client';

import { PropsWithChildren, useEffect } from 'react';
import i18n, { I18N_STORAGE_KEY } from '@/lib/i18n';
import { useSyncLanguage } from '@/lib/useSyncLanguage';

export function I18nProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    const storedLanguage = window.localStorage.getItem(I18N_STORAGE_KEY);
    if (storedLanguage && storedLanguage !== i18n.language) {
      i18n.changeLanguage(storedLanguage);
    }
  }, []);
  useSyncLanguage();

  return children;
}
