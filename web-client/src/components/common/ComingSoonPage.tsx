'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { InfoPage } from './InfoPage';

// Página provisional para secciones cuyo contenido (p. ej. textos legales) aún no está redactado.
export function ComingSoonPage({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation();
  return (
    <InfoPage title={t(titleKey)}>
      <p>{t('web.pages.comingSoon')}</p>
      <Link href="/" className="inline-block text-primary-600 hover:underline">
        {t('web.pages.backHome')}
      </Link>
    </InfoPage>
  );
}
