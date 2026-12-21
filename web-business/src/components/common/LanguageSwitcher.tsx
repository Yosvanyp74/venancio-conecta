'use client';

import { useTranslation } from 'react-i18next';
import { I18N_STORAGE_KEY } from '@/lib/i18n';

const languageOptions = [
  { value: 'pt', label: 'Português (Brasil)' },
  { value: 'es', label: 'Español' },
];

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const current = i18n.resolvedLanguage || i18n.language;

  return (
    <label className="flex items-center gap-2 text-sm text-gray-600">
      <span className="sr-only">{t('common.language')}</span>
      <select
        value={current}
        onChange={(e) => {
          const nextLanguage = e.target.value;
          window.localStorage.setItem(I18N_STORAGE_KEY, nextLanguage);
          i18n.changeLanguage(nextLanguage);
        }}
        className="rounded-lg border border-gray-300 px-2 py-1 text-sm text-gray-700"
        aria-label={t('common.language')}
        title={t('common.language')}
      >
        {languageOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
