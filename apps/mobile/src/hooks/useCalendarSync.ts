import { useEffect } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useQueryClient } from '@tanstack/react-query';
import { syncCalendar } from '@/utils/eventCalendar';

/**
 * Mantiene el calendario del teléfono al día con los eventos guardados: al abrir la app, al volver a ella
 * (también tocando el aviso) y al recibir un aviso de evento con la app abierta.
 */
export function useCalendarSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const run = () => {
      syncCalendar()
        .then((changed) => {
          if (!changed) return;
          queryClient.invalidateQueries({ queryKey: ['event'] });
          queryClient.invalidateQueries({ queryKey: ['events'] });
        })
        .catch((error) => console.warn('[calendario] no se pudo sincronizar', error));
    };
    run();
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    const push = Notifications.addNotificationReceivedListener((n) => {
      if (n.request.content.data?.type !== 'EVENT_REMINDER') return;
      queryClient.invalidateQueries({ queryKey: ['event'] });
      run();
    });
    return () => {
      app.remove();
      push.remove();
    };
  }, [queryClient]);
}
