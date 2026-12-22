import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { utilitiesApi } from '@/api/utilities';

export function useUtilities() {
  return useQuery({
    queryKey: ['utilities'],
    queryFn: utilitiesApi.get,
    // Con la copia sin conexión se reintenta al volver a entrar; si no, basta cada 5 minutos.
    staleTime: (query) => (query.state.data?.offline ? 0 : 5 * 60 * 1000),
  });
}

/** La hora actual, al minuto y al volver a la app: la guardia y las próximas salidas dependen de ella. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 60 * 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return now;
}
