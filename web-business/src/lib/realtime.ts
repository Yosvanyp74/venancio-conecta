'use client';

import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import apiClient, { API_URL, TOKEN_KEY } from '@/lib/api/client';

export type OrderEventName = 'order:new' | 'order:updated';
export interface OrderEventPayload {
  orderId: string;
  number: number;
  status: string;
}

// Los eventos solo avisan de que algo cambió; los datos se vuelven a pedir a la API.
export const WS_URL = `${API_URL.replace(/\/api\/?$/, '')}/orders`;
const MAX_AUTH_RETRIES = 3;

/** ¿Hay conexión en vivo? Las pantallas relajan su polling mientras sea true. */
export const useRealtimeStatus = create<{ connected: boolean; set: (v: boolean) => void }>((set) => ({
  connected: false,
  set: (connected) => set({ connected }),
}));

export function useOrdersRealtime(onEvent: (event: OrderEventName, payload: OrderEventPayload) => void, businessId?: string) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const setConnected = useRealtimeStatus((s) => s.set);

  useEffect(() => {
    if (!businessId) return;
    const socket: Socket = io(WS_URL, {
      auth: (cb) => cb({ token: localStorage.getItem(TOKEN_KEY) }),
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 15_000,
    });
    let authRetries = 0;

    socket.on('connect', () => {
      authRetries = 0;
      setConnected(true);
      socket.emit('business:subscribe', businessId);
    });
    socket.on('disconnect', () => setConnected(false));
    // Token vencido: cualquier llamada autenticada lo renueva (interceptor de axios) y se reconecta.
    socket.on('connect_error', async (error) => {
      // Solo el rechazo de autenticación necesita acción; los fallos de red los reintenta socket.io.
      if (error.message !== 'unauthorized' || authRetries++ >= MAX_AUTH_RETRIES) return;
      try {
        await apiClient.get('/auth/me');
      } catch {
        return;
      }
      socket.connect();
    });
    socket.on('order:new', (payload: OrderEventPayload) => handler.current('order:new', payload));
    socket.on('order:updated', (payload: OrderEventPayload) => handler.current('order:updated', payload));

    return () => {
      setConnected(false);
      socket.disconnect();
    };
  }, [businessId, setConnected]);
}
