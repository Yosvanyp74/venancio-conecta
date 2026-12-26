import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import i18n from 'i18next';
import { utilitiesApi } from '@/lib/api/utilities';

export function useUtilities() {
  return useQuery({ queryKey: ['utilities'], queryFn: utilitiesApi.get, staleTime: 5 * 60 * 1000 });
}

/** La hora actual, al minuto y al volver a la pestaña: la guardia y las próximas salidas dependen de ella. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 60 * 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}

/** «sex., 25/12, 22:00» en la hora de la ciudad, esté donde esté quien mira. */
export const formatDuty = (date: string, timezone: string) =>
  new Intl.DateTimeFormat(i18n.language?.startsWith('es') ? 'es' : 'pt-BR', {
    timeZone: timezone, weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(date));
