import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources, defaultLanguage, supportedLanguages, namespaces } from '@i18n/index';

const STORAGE_KEY = 'vc-lang';

const languageDetector: any = {
  type: 'languageDetector',
  async: true,
  detect: (callback: (lang: string) => void) => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((lang) => callback(lang || defaultLanguage))
      .catch(() => callback(defaultLanguage));
  },
  init: () => {},
  cacheUserLanguage: (lang: string) => {
    AsyncStorage.setItem(STORAGE_KEY, lang).catch(() => {});
  },
};

if (!i18n.isInitialized) {
  i18n
    .use(languageDetector)
    .use(initReactI18next)
    .init({
      resources,
      fallbackLng: defaultLanguage,
      supportedLngs: supportedLanguages,
      ns: namespaces,
      defaultNS: 'common',
      nsSeparator: '.',
      interpolation: { escapeValue: false },
      returnNull: false,
    });
} else if (__DEV__) {
  // Al editar una traducción Metro vuelve a ejecutar este archivo: sin esto saldría la clave hasta recargar.
  for (const [lang, bundles] of Object.entries(resources)) {
    for (const [ns, bundle] of Object.entries(bundles)) i18n.addResourceBundle(lang, ns, bundle, true, true);
  }
} else {
  // Recarga en caliente (desarrollo): sin esto, los textos nuevos salen como claves hasta recargar.
  for (const [lng, bundles] of Object.entries(resources)) {
    for (const [ns, texts] of Object.entries(bundles)) i18n.addResourceBundle(lng, ns, texts, true, true);
  }
}

export { STORAGE_KEY as I18N_STORAGE_KEY };
export default i18n;
