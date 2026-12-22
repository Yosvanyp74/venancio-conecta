import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import RootNavigator from '@/navigation';
import { useAuthStore } from '@/store/authStore';
import i18n from '@/utils/i18n';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5,
    },
  },
});

// Al salir o cambiar de cuenta se borra lo descargado: no debe verse con otro usuario.
useAuthStore.subscribe((state, prev) => {
  if (prev.user && prev.user.id !== state.user?.id) queryClient.clear();
});

// La API traduce algunos textos (p. ej. categorías): al cambiar de idioma se vuelven a pedir.
i18n.on('languageChanged', () => {
  queryClient.invalidateQueries();
});

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
          <StatusBar style="auto" />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
