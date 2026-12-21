'use client';

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources, defaultLanguage, supportedLanguages, namespaces } from '@i18n/index';

const STORAGE_KEY = 'vc-lang';

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      lng: defaultLanguage,
      resources,
      fallbackLng: defaultLanguage,
      supportedLngs: supportedLanguages,
      ns: namespaces,
      nsSeparator: '.',
      defaultNS: 'common',
      interpolation: { escapeValue: false },
      returnNull: false,
    });
}

export { STORAGE_KEY as I18N_STORAGE_KEY };
export default i18n;
