'use client';

import { useEffect, useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { InfoPage } from '@/components/common/InfoPage';
import { settingsApi, type PublicSettings } from '@/lib/api/settings';

export default function ContactPage() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<PublicSettings | null>(null);

  useEffect(() => {
    settingsApi.getPublic().then(setSettings).catch(() => {});
  }, []);

  const hasContact = !!(settings?.contactEmail || settings?.supportPhone);

  return (
    <InfoPage title={t('web.pages.contactTitle')}>
      <p>{t('web.pages.contactIntro')}</p>
      {hasContact ? (
        <ul className="space-y-3">
          {settings?.contactEmail && (
            <li className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-primary-600" aria-hidden="true" />
              <span className="sr-only">{t('web.pages.contactEmail')}</span>
              <a href={`mailto:${settings.contactEmail}`} className="text-primary-600 hover:underline">
                {settings.contactEmail}
              </a>
            </li>
          )}
          {settings?.supportPhone && (
            <li className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-primary-600" aria-hidden="true" />
              <span className="sr-only">{t('web.pages.contactPhone')}</span>
              <a href={`tel:${settings.supportPhone}`} className="text-primary-600 hover:underline">
                {settings.supportPhone}
              </a>
            </li>
          )}
        </ul>
      ) : (
        <p className="text-gray-500">{t('web.pages.contactEmpty')}</p>
      )}
    </InfoPage>
  );
}
