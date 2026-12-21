import i18n from 'i18next';
import { create } from 'zustand';
import { authApi } from '@/lib/api/auth';
import type { User, LoginRequest } from '@/types';

interface AdminStore {
  user: User | null;
  isLoading: boolean;
  sidebarOpen: boolean;
  login: (data: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  toggleSidebar: () => void;
}

export const useAdminStore = create<AdminStore>((set) => ({
  user: null,
  isLoading: true,
  sidebarOpen: true,

  login: async (data) => {
    const res = await authApi.login(data);
    if (!['ADMIN', 'MODERATOR'].includes(res.user.role)) {
      throw new Error(i18n.t('web.admin.unauthorized'));
    }
    localStorage.setItem('admin-token', res.accessToken);
    localStorage.setItem('admin-refresh-token', res.refreshToken);
    set({ user: res.user });
  },

  logout: async () => {
    try { await authApi.logout(); } catch {}
    localStorage.removeItem('admin-token');
    localStorage.removeItem('admin-refresh-token');
    set({ user: null });
  },

  checkAuth: async () => {
    try {
      const token = localStorage.getItem('admin-token');
      if (!token) { set({ user: null, isLoading: false }); return; }
      const user = await authApi.getMe();
      if (!['ADMIN', 'MODERATOR'].includes(user.role)) {
        localStorage.removeItem('admin-token');
        set({ user: null, isLoading: false });
        return;
      }
      set({ user, isLoading: false });
    } catch {
      localStorage.removeItem('admin-token');
      set({ user: null, isLoading: false });
    }
  },

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
}));
