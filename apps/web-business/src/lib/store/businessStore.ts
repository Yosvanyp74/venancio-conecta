import i18n from 'i18next';
import { create } from 'zustand';
import { authApi, businessApi } from '@/lib/api/merchant';
import { REFRESH_KEY, TOKEN_KEY } from '@/lib/api/client';
import type { Business, User } from '@/types';

const SELECTED_KEY = 'business-selected';

interface BusinessStore {
  user: User | null;
  businesses: Business[];
  businessId: string | null;
  isLoading: boolean;
  sidebarOpen: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  refreshBusinesses: () => Promise<void>;
  selectBusiness: (id: string) => void;
  toggleSidebar: () => void;
}

function pickBusiness(businesses: Business[]): string | null {
  const stored = typeof window !== 'undefined' ? localStorage.getItem(SELECTED_KEY) : null;
  return businesses.find((b) => b.id === stored)?.id ?? businesses[0]?.id ?? null;
}

function clearTokens() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

// El panel lo usa cualquier usuario dueño de al menos un negocio (no depende del rol).
export const useBusinessStore = create<BusinessStore>((set, get) => ({
  user: null,
  businesses: [],
  businessId: null,
  isLoading: true,
  sidebarOpen: true,

  login: async (email, password) => {
    const res = await authApi.login(email, password);
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(REFRESH_KEY, res.refreshToken);
    const businesses = await businessApi.mine();
    if (businesses.length === 0) {
      clearTokens();
      throw new Error(i18n.t('marketplace.merchant.login.noBusiness'));
    }
    set({ user: res.user, businesses, businessId: pickBusiness(businesses) });
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // la sesión se cierra en el cliente igualmente
    }
    clearTokens();
    set({ user: null, businesses: [], businessId: null });
  },

  checkAuth: async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      set({ user: null, isLoading: false });
      return;
    }
    try {
      const [user, businesses] = await Promise.all([authApi.me(), businessApi.mine()]);
      if (businesses.length === 0) {
        clearTokens();
        set({ user: null, businesses: [], isLoading: false });
        return;
      }
      set({ user, businesses, businessId: pickBusiness(businesses), isLoading: false });
    } catch {
      clearTokens();
      set({ user: null, isLoading: false });
    }
  },

  refreshBusinesses: async () => {
    const businesses = await businessApi.mine();
    set({ businesses, businessId: get().businessId ?? pickBusiness(businesses) });
  },

  selectBusiness: (id) => {
    localStorage.setItem(SELECTED_KEY, id);
    set({ businessId: id });
  },

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
}));

export function useCurrentBusiness(): Business | null {
  return useBusinessStore((s) => s.businesses.find((b) => b.id === s.businessId) ?? null);
}
