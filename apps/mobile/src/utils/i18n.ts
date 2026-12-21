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
}

export { STORAGE_KEY as I18N_STORAGE_KEY };
export default i18n;
