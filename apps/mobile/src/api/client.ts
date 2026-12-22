import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import i18n from 'i18next';
import { storage } from '../utils/storage';
import { API_URL, CITY_SLUG } from '../utils/constants';

// authStore se registra aquí: importarlo crearía un ciclo (authStore → api/auth → client).
let onSessionExpired: () => void = () => {};
export const setOnSessionExpired = (handler: () => void) => {
  onSessionExpired = handler;
};

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

// Request interceptor — attach JWT
apiClient.interceptors.request.use(async (config) => {
  const token = await storage.getItem<string>('accessToken');
  // i18n manda: al cambiar de idioma, AsyncStorage puede tardar un instante en guardarlo.
  const language = i18n.language || (await AsyncStorage.getItem('vc-lang')) || 'pt';

  // For FormData, let the adapter set multipart boundary automatically.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (config.headers && typeof (config.headers as any).set === 'function') {
      (config.headers as any).set('Content-Type', undefined);
    } else if (config.headers) {
      delete (config.headers as any)['Content-Type'];
      delete (config.headers as any)['content-type'];
    }
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['Accept-Language'] = language;
  config.headers['X-City'] = CITY_SLUG;
  return config;
});

// Response interceptor — auto-refresh on 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = await storage.getItem<string>('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        await storage.setItem('accessToken', data.accessToken);
        if (data.refreshToken) {
          await storage.setItem('refreshToken', data.refreshToken);
        }
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return apiClient(originalRequest);
      } catch {
        await storage.removeItem('accessToken');
        await storage.removeItem('refreshToken');
        // Limpiar estado de auth para redirigir al login sin llamar la API
        onSessionExpired();
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
