import { Alert } from 'react-native';
import i18n from 'i18next';
import { create } from 'zustand';
import { storage } from '../utils/storage';
import { authApi } from '../api/auth';
import { setOnSessionExpired } from '../api/client';
import { unregisterPush } from '../utils/pushNotifications';
import type { User, LoginRequest, RegisterRequest } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  /** Cambia al cerrarse una sesión: la navegación empieza de cero y no queda nada de esa cuenta en pantalla. */
  sessionId: number;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  setUser: (user: User) => void;
}

const USER_KEY = 'sessionUser';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  sessionId: 0,

  login: async (data) => {
    const res = await authApi.login(data);
    await storage.setItem('accessToken', res.accessToken);
    await storage.setItem('refreshToken', res.refreshToken);
    // La respuesta del acceso trae pocos datos: el perfil completo se pide aparte.
    const user = await authApi.getMe().catch(() => res.user);
    set({ user, isAuthenticated: true });
  },

  register: async (data) => {
    const res = await authApi.register(data);
    await storage.setItem('accessToken', res.accessToken);
    await storage.setItem('refreshToken', res.refreshToken);
    // La respuesta del acceso trae pocos datos: el perfil completo se pide aparte.
    const user = await authApi.getMe().catch(() => res.user);
    set({ user, isAuthenticated: true });
  },

  logout: async () => {
    // Antes de borrar el token de acceso: la baja del dispositivo necesita sesión.
    await unregisterPush();
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    await storage.removeItem('accessToken');
    await storage.removeItem('refreshToken');
    endSession();
  },

  checkAuth: async () => {
    try {
      const token = await storage.getItem<string>('accessToken');
      if (!token) {
        set({ isLoading: false });
        return;
      }
      // Se entra con los datos guardados, sin esperar a la red: así la app también abre sin internet.
      const saved = await storage.getItem<User>(USER_KEY);
      if (saved) set({ user: saved, isAuthenticated: true, isLoading: false });
      const { sessionId } = useAuthStore.getState();
      const user = await authApi.getMe();
      // Si mientras tanto se cerró la sesión, esta respuesta ya no cuenta.
      if (useAuthStore.getState().sessionId === sessionId) set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      // Si la sesión ya no vale, el cliente HTTP la cierra (onSessionExpired). Un fallo de red no la borra.
      console.warn('[sesión] no se pudo comprobar', error);
      set({ isLoading: false });
    }
  },

  setUser: (user) => set({ user }),
}));

function endSession() {
  useAuthStore.setState((s) => ({ user: null, isAuthenticated: false, sessionId: s.sessionId + 1 }));
}

// Copia del usuario para abrir la app sin internet.
useAuthStore.subscribe((state, prev) => {
  if (state.user === prev.user) return;
  const saved = state.user ? storage.setItem(USER_KEY, state.user) : storage.removeItem(USER_KEY);
  saved.catch((error) => console.warn('[sesión] no se pudo guardar el usuario', error));
});

// Sesión caducada y sin poder renovarse: se sigue como visitante. A quien nunca entró no se le dice nada.
setOnSessionExpired(() => {
  if (!useAuthStore.getState().user) return;
  endSession();
  Alert.alert(i18n.t('mobile.guest.expiredTitle'), i18n.t('mobile.guest.expired'));
});
