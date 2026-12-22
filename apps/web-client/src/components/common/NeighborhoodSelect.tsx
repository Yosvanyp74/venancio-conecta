'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { citiesApi } from '@/lib/api/cities';
import { useAuthStore } from '@/lib/store/authStore';

interface NeighborhoodSelectProps {
  value?: string | null;
  /** Texto vacío = ninguno. */
  onChange: (value: string) => void;
  /** `filter`: filtro de una lista. `field`: campo de un formulario. */
  variant: 'filter' | 'field';
  label?: string;
}

/** Barrio de la ciudad. No aparece si la ciudad no tiene barrios cargados. */
export function NeighborhoodSelect({ value, onChange, variant, label }: NeighborhoodSelectProps) {
  const { t } = useTranslation();
  const mine = useAuthStore((s) => s.user?.neighborhood);
  const { data: city } = useQuery({ queryKey: ['city', 'current'], queryFn: citiesApi.current });
  const all = city?.neighborhoods ?? [];

  // Un barrio que la administración quitó ya no vale: la API lo rechazaría al publicar.
  const outdated = !!city && !!value && !city.neighborhoods.includes(value);
  useEffect(() => {
    if (outdated) onChange('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outdated]);

  if (all.length === 0) return null;

  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">{label ?? t('mobile.neighborhood.title')}</span>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} className="input-field">
        <option value="">{t(variant === 'filter' ? 'mobile.neighborhood.all' : 'mobile.neighborhood.none')}</option>
        {/* El barrio propio va primero: es el que casi siempre se busca. */}
        {mine && all.includes(mine) && <option value={mine}>{`${mine} (${t('mobile.neighborhood.mine')})`}</option>}
        {all.filter((n) => n !== mine).map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </select>
    </label>
  );
}
