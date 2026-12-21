import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const KEY = 'merchant-business';

interface MerchantState {
  selectedId: string | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  select: (id: string) => void;
}

// Solo recuerda qué negocio está activo; los datos del negocio vienen de react-query.
export const useMerchantStore = create<MerchantState>((set) => ({
  selectedId: null,
  hydrated: false,
  hydrate: async () => {
    const selectedId = await AsyncStorage.getItem(KEY);
    set({ selectedId, hydrated: true });
  },
  select: (id) => {
    AsyncStorage.setItem(KEY, id).catch(() => {});
    set({ selectedId: id });
  },
}));
