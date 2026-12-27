'use client';
import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/api/settings';
import { brand } from '../../../../../packages/brand/tokens';

export function useCityName() {
  const query = useQuery({ queryKey: ['settings', 'public'], queryFn: settingsApi.getPublic, staleTime: 300_000 });
  return { cityName: query.data?.cityName || brand.defaultCity, cityState: query.data?.cityState || brand.defaultState };
}
