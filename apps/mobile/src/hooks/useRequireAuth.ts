import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '@/store/authStore';

/**
 * Para lo que necesita cuenta (escribir, guardar, publicar, pedir…): con sesión ejecuta la acción;
 * a un visitante le abre el acceso y, al entrar, vuelve a la misma pantalla.
 */
export function useRequireAuth() {
  const navigation = useNavigation<any>();
  return useCallback(
    (action: () => void) => {
      if (useAuthStore.getState().isAuthenticated) action();
      else navigation.navigate('Auth');
    },
    [navigation],
  );
}
