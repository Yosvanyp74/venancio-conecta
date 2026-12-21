'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InfoPage } from '@/components/common/InfoPage';
import { settingsApi } from '@/lib/api/settings';
import { brand } from '../../../../../packages/brand/tokens';

export default function AboutPage() {
  const { t } = useTranslation();
  const [name, setName] = useState<string>(brand.name);
  const [city, setCity] = useState<string>(brand.defaultCity);
  const [description, setDescription] = useState('');

  useEffect(() => {
    settingsApi
      .getPublic()
      .then((s) => {
        setName(s.platformName || brand.name);
        setCity(s.cityName || brand.defaultCity);
        setDescription(s.platformDescription || '');
      })
      .catch(() => {});
  }, []);

  return (
    <InfoPage title={t('web.pages.aboutTitle', { name })}>
      <p>{description || t('web.pages.aboutBody', { name, city })}</p>
    </InfoPage>
  );
}
