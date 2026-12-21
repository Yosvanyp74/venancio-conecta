import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import apiClient from '@/api/client';
import { SOCKET_URL } from '@/utils/constants';
import { storage } from '@/utils/storage';

export interface OrderEventPayload {
  orderId: string;
  number: number;
  status: string;
}

const MAX_AUTH_RETRIES = 3;

/**
 * Avisos en vivo de los pedidos del usuario. Los eventos solo indican que algo cambió:
 * la pantalla vuelve a pedir los datos. Devuelve si hay conexión (para relajar el polling).
 */
export function useOrdersRealtime(onEvent: (payload: OrderEventPayload) => void, enabled = true, businessId?: string | null) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const socket: Socket = io(`${SOCKET_URL}/orders`, {
      auth: (cb) => {
        storage.getItem<string>('accessToken').then((token) => cb({ token }));
      },
      transports: ['websocket'],
      reconnectionDelayMax: 15_000,
    });
    let authRetries = 0;

    socket.on('connect', () => {
      authRetries = 0;
      setConnected(true);
      // El comerciante también escucha los pedidos de su negocio (la sala se pierde al reconectar).
      if (businessId) socket.emit('business:subscribe', businessId);
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', async (error) => {
      // Solo el rechazo de autenticación necesita acción; los fallos de red los reintenta socket.io.
      if (error.message !== 'unauthorized' || authRetries++ >= MAX_AUTH_RETRIES) return;
      try {
        await apiClient.get('/auth/me'); // el interceptor renueva el token si hace falta
      } catch {
        return;
      }
      socket.connect();
    });
    socket.on('order:updated', (payload: OrderEventPayload) => handler.current(payload));
    if (businessId) socket.on('order:new', (payload: OrderEventPayload) => handler.current(payload));

    return () => {
      setConnected(false);
      socket.disconnect();
    };
  }, [enabled, businessId]);

  return { connected };
}
