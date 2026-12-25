import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '@/api/notifications';
import { storage } from '@/utils/storage';
import { SOCKET_URL } from '@/utils/constants';
import { brand } from '../../../../packages/brand/tokens';

const TOKEN_KEY = 'pushToken';

// Con la app abierta también se muestra el aviso (el socket ya refresca las pantallas).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: brand.name,
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
  });
}

/** Pide permiso, obtiene el token de Expo y lo registra en el backend. Devuelve el token o null. */
export async function registerForPush(): Promise<string | null> {
  // Los simuladores no pueden recibir push remotos.
  if (!Device.isDevice) return null;

  await ensureAndroidChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);

  await notificationsApi.registerDevice(token, Platform.OS === 'ios' ? 'ios' : 'android', {
    model: Device.modelName,
    osVersion: Device.osVersion,
  });
  await storage.setItem(TOKEN_KEY, token);
  return token;
}

/** Quita este dispositivo del backend (al cerrar sesión). No lanza: el cierre de sesión debe continuar. */
export async function unregisterPush(): Promise<void> {
  try {
    const token = await storage.getItem<string>(TOKEN_KEY);
    if (!token) return;
    await notificationsApi.unregisterDevice(token);
    await storage.removeItem(TOKEN_KEY);
  } catch (error) {
    console.warn('[push] no se pudo dar de baja el dispositivo', error);
  }
}

export type NoticeData = {
  type?: string;
  orderId?: string;
  eventId?: string;
  jobId?: string;
  jobTitle?: string;
  listingId?: string;
  audience?: 'business' | 'customer' | 'owner' | 'applicant';
  planBusinessId?: string;
  reviewedBusinessId?: string;
  bannerId?: string;
  highlightedJobId?: string;
  senderId?: string;
  senderName?: string;
  senderAvatar?: string | null;
};

// El push lleva la ruta tal como está en la base; la API solo completa las respuestas HTTP.
const avatarUrl = (avatar?: string | null) =>
  avatar?.startsWith('/') ? `${SOCKET_URL}${avatar}` : (avatar ?? undefined);

/** Pantalla a la que lleva un aviso al tocarlo, en el push o en la lista. `null` si no tiene ninguna propia. */
export function routeForNotice(data: NoticeData, hasBusiness: boolean): { tab: string; screen: string; params?: object } | null {
  if (data.orderId && (data.type === 'NEW_ORDER' || data.type === 'ORDER_UPDATE')) {
    if (data.audience === 'business' && hasBusiness) {
      return { tab: 'BusinessTab', screen: 'MerchantOrderDetail', params: { id: data.orderId } };
    }
    return { tab: 'ProfileTab', screen: 'OrderDetail', params: { id: data.orderId } };
  }
  if (data.type === 'EVENT_REMINDER' && data.eventId) {
    return { tab: 'HomeTab', screen: 'EventDetail', params: { id: data.eventId } };
  }
  if (data.type === 'JOB_APPLICATION' && data.jobId) {
    if (data.audience === 'business' && hasBusiness) {
      return { tab: 'BusinessTab', screen: 'MerchantApplications', params: { jobId: data.jobId, title: data.jobTitle ?? '' } };
    }
    return data.audience === 'owner'
      ? { tab: 'ProfileTab', screen: 'DayJobApplicants', params: { id: data.jobId, title: data.jobTitle ?? '' } }
      : { tab: 'HomeTab', screen: 'JobDetail', params: { id: data.jobId } };
  }
  if (data.type === 'ALERT_MATCH' && (data.jobId || data.listingId)) {
    return data.jobId
      ? { tab: 'HomeTab', screen: 'JobDetail', params: { id: data.jobId } }
      : { tab: 'HomeTab', screen: 'ListingDetail', params: { id: data.listingId } };
  }
  if (data.type === 'LISTING_UPDATE' && data.listingId) return { tab: 'ProfileTab', screen: 'MyListings' };
  if (data.reviewedBusinessId && hasBusiness) return { tab: 'BusinessTab', screen: 'MerchantHome' };
  if (data.planBusinessId && hasBusiness) return { tab: 'BusinessTab', screen: 'MerchantPlan' };
  if (data.bannerId && hasBusiness) return { tab: 'BusinessTab', screen: 'MerchantAds' };
  if (data.highlightedJobId && hasBusiness) return { tab: 'BusinessTab', screen: 'MerchantJobs' };
  if (data.type === 'NEW_MESSAGE' && data.senderId) {
    return {
      tab: 'MessagesTab',
      screen: 'Chat',
      params: { userId: data.senderId, userName: data.senderName ?? '', userAvatar: avatarUrl(data.senderAvatar) },
    };
  }
  return null;
}

/**
 * Registra el dispositivo al iniciar sesión y lleva a la pantalla correcta cuando se toca un aviso
 * (también si la app estaba cerrada). Se monta una sola vez dentro del navegador de la app.
 */
export function usePushNotifications(hasBusiness: boolean, userId?: string) {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const handled = useRef<string | null>(null);
  const lastResponse = Notifications.useLastNotificationResponse();

  // El permiso se pide al entrar con una cuenta, no a los visitantes.
  useEffect(() => {
    if (!userId) return;
    registerForPush().catch((error) => console.warn('[push] no se pudo registrar el dispositivo', error));
  }, [userId]);

  // Un aviso recibido con la app abierta refresca notificaciones y panel.
  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener(() => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['merchant'] });
      queryClient.invalidateQueries({ queryKey: ['dayJobs'] });
      queryClient.invalidateQueries({ queryKey: ['myListings'] });
    });
    return () => sub.remove();
  }, [queryClient]);

  useEffect(() => {
    if (!lastResponse) return;
    const id = lastResponse.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;

    const data = (lastResponse.notification.request.content.data ?? {}) as NoticeData;
    const target = routeForNotice(data, hasBusiness) ?? { tab: 'ProfileTab', screen: 'Notifications' };
    navigation.navigate('App', {
      screen: target.tab,
      // initial: false deja la pantalla principal de la pestaña debajo, para poder volver.
      params: { screen: target.screen, params: target.params, initial: false },
    });
  }, [lastResponse, hasBusiness, navigation]);
}
