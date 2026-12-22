import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from '@/store/authStore';
import WelcomeScreen from '@/screens/welcome/WelcomeScreen';
import { storage } from '@/utils/storage';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';
import { colors } from '@/theme';
import type { RootStackParamList } from '@/types';

const Stack = createStackNavigator<RootStackParamList>();
const WELCOME_KEY = 'welcomeSeen';

/** La app se abre siempre; el acceso (Auth) va por encima solo cuando algo necesita cuenta. */
const RootNavigator: React.FC = () => {
  const { isAuthenticated, isLoading, checkAuth, sessionId } = useAuthStore();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  // null: aún no se sabe si ya vio la bienvenida
  const [welcomeSeen, setWelcomeSeen] = useState<boolean | null>(null);
  const wantsAccount = useRef(false);

  useEffect(() => {
    checkAuth();
    storage
      .getItem<boolean>(WELCOME_KEY)
      .then((seen) => setWelcomeSeen(!!seen))
      .catch(() => setWelcomeSeen(true));
  }, [checkAuth]);

  if (isLoading || welcomeSeen === null) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Quien ya tenía la sesión abierta conoce la app: no se le interrumpe.
  if (!welcomeSeen && !isAuthenticated) {
    return (
      <WelcomeScreen
        onDone={(account) => {
          wantsAccount.current = account;
          setWelcomeSeen(true);
          storage.setItem(WELCOME_KEY, true).catch((error) => console.warn('[bienvenida] no se pudo recordar', error));
        }}
      />
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        if (!wantsAccount.current) return;
        wantsAccount.current = false;
        navigationRef.navigate('Auth', { screen: 'Register', initial: false });
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="App" component={AppNavigator} navigationKey={`session-${sessionId}`} />
        {!isAuthenticated && <Stack.Screen name="Auth" component={AuthNavigator} options={{ presentation: 'modal' }} />}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});

export default RootNavigator;
