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

// Una sola renovación a la vez: el token de renovación sirve una vez y varias peticiones caducan juntas.
let refreshing: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = await storage.getItem<string>('refreshToken');
  if (!refreshToken) throw new Error('No refresh token');
  const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken }, { timeout: 15000 });
  await storage.setItem('accessToken', data.accessToken);
  if (data.refreshToken) await storage.setItem('refreshToken', data.refreshToken);
  return data.accessToken;
}

/** Sin respuesta, saturado o caído: no dice nada sobre la sesión. */
const isTemporary = (error: unknown) =>
  axios.isAxiosError(error) && (!error.response || error.response.status === 429 || error.response.status >= 500);

// Response interceptor — auto-refresh on 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        refreshing ??= refreshAccessToken().finally(() => {
          refreshing = null;
        });
        originalRequest.headers.Authorization = `Bearer ${await refreshing}`;
      } catch (refreshError) {
        if (!isTemporary(refreshError)) {
          await storage.removeItem('accessToken');
          await storage.removeItem('refreshToken');
          // Limpiar el estado de sesión sin llamar a la API
          onSessionExpired();
        }
        return Promise.reject(error);
      }
      return apiClient(originalRequest);
    }
    return Promise.reject(error);
  },
);

export default apiClient;
