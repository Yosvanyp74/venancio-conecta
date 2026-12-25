'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { InfoPage } from './InfoPage';
import { settingsApi } from '@/lib/api/settings';
import { brand } from '../../../../../packages/brand/tokens';

/** Términos o privacidad: los textos viven en `packages/i18n` (legal.json), compartidos con el móvil. */
export function LegalPage({ doc }: { doc: 'terms' | 'privacy' }) {
  const { t } = useTranslation();
  const { data: settings } = useQuery({ queryKey: ['settings', 'public'], queryFn: settingsApi.getPublic });
  const sections = t(`legal.docs.${doc}.sections`, {
    returnObjects: true,
    name: settings?.platformName || brand.name,
    city: settings?.cityName || brand.defaultCity,
  }) as { title: string; body: string }[];

  return (
    <InfoPage title={t(`legal.docs.${doc}.title`)}>
      <p className="rounded-lg bg-accent-50 px-4 py-3 text-sm text-accent-800">{t('legal.draft')}</p>
      {sections.map((s) => (
        <section key={s.title}>
          <h2 className="text-lg font-semibold text-gray-900">{s.title}</h2>
          <p className="mt-1">{s.body}</p>
        </section>
      ))}
      {doc === 'privacy' && (
        <Link href="/delete-account" className="inline-block text-primary-600 hover:underline">
          {t('common.mobileSettings.actions.deleteAccount')}
        </Link>
      )}
      <section>
        <h2 className="text-lg font-semibold text-gray-900">{t('legal.contact')}</h2>
        {settings?.contactEmail ? (
          <a href={`mailto:${settings.contactEmail}`} className="mt-1 inline-block text-primary-600 hover:underline">
            {settings.contactEmail}
          </a>
        ) : (
          <p className="mt-1">{t('legal.contactEmpty')}</p>
        )}
      </section>
    </InfoPage>
  );
}
