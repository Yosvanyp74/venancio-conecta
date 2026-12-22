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
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (data) => {
    const res = await authApi.login(data);
    await storage.setItem('accessToken', res.accessToken);
    await storage.setItem('refreshToken', res.refreshToken);
    set({ user: res.user, isAuthenticated: true });
  },

  register: async (data) => {
    const res = await authApi.register(data);
    await storage.setItem('accessToken', res.accessToken);
    await storage.setItem('refreshToken', res.refreshToken);
    set({ user: res.user, isAuthenticated: true });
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
    set({ user: null, isAuthenticated: false });
  },

  checkAuth: async () => {
    try {
      const token = await storage.getItem<string>('accessToken');
      if (!token) {
        set({ isLoading: false });
        return;
      }
      const user = await authApi.getMe();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch {
      await storage.removeItem('accessToken');
      await storage.removeItem('refreshToken');
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  setUser: (user) => set({ user }),
}));

// Sesión caducada y sin poder renovarse: volver al login.
setOnSessionExpired(() => useAuthStore.setState({ user: null, isAuthenticated: false }));
