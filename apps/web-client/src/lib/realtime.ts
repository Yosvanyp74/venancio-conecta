'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import apiClient from '@/lib/api/client';

export type OrderEventName = 'order:new' | 'order:updated';
export interface OrderEventPayload {
  orderId: string;
  number: number;
  status: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
export const WS_URL = `${API_URL.replace(/\/api\/?$/, '')}/orders`;
const MAX_AUTH_RETRIES = 3;

/**
 * Avisos en vivo de los pedidos del usuario. Los eventos solo indican que algo cambió:
 * la pantalla vuelve a pedir los datos. Devuelve si hay conexión (para relajar el polling).
 */
export function useOrdersRealtime(onEvent: (payload: OrderEventPayload) => void, enabled = true) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const socket: Socket = io(WS_URL, {
      auth: (cb) => cb({ token: localStorage.getItem('accessToken') }),
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 15_000,
    });
    let authRetries = 0;

    socket.on('connect', () => {
      authRetries = 0;
      setConnected(true);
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

    return () => {
      setConnected(false);
      socket.disconnect();
    };
  }, [enabled]);

  return { connected };
}
