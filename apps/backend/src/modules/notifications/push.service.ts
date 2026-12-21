import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_TOKEN_RE = /^(Expo|Exponent)PushToken\[[^\]]+\]$/;
const BATCH_SIZE = 100; // límite de la API de Expo por petición

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  message?: string;
  details?: { error?: string };
}

/**
 * Envío de notificaciones push con el servicio de Expo.
 * Nunca lanza al enviar: un push fallido no debe romper el flujo que lo origina.
 */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(private readonly prisma: PrismaService) {}

  async registerDevice(
    userId: string,
    token: string,
    platform: string,
    deviceInfo?: Record<string, any>,
  ) {
    if (!EXPO_TOKEN_RE.test(token)) {
      throw new BadRequestException('Token de notificaciones inválido');
    }
    // El token es único: si el dispositivo cambia de cuenta, pasa a la nueva.
    await this.prisma.deviceToken.upsert({
      where: { token },
      create: { userId, token, platform, deviceInfo: deviceInfo as any, isActive: true },
      update: { userId, platform, deviceInfo: deviceInfo as any, isActive: true },
    });
    return { registered: true };
  }

  async unregisterDevice(userId: string, token: string) {
    await this.prisma.deviceToken.updateMany({
      where: { userId, token },
      data: { isActive: false },
    });
    return { registered: false };
  }

  /** Envía un push a todos los dispositivos activos del usuario (si no lo desactivó en sus ajustes). */
  async sendToUser(userId: string, payload: PushPayload): Promise<void> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { pushNotifications: true },
      });
      if (!user?.pushNotifications) return;

      const devices = await this.prisma.deviceToken.findMany({
        where: { userId, isActive: true },
        select: { token: true },
      });
      if (devices.length === 0) return;

      const tokens = devices.map((d) => d.token);
      for (let i = 0; i < tokens.length; i += BATCH_SIZE) {
        await this.sendBatch(tokens.slice(i, i + BATCH_SIZE), payload);
      }
    } catch (error) {
      this.logger.error(`No se pudo enviar el push al usuario ${userId}`, error as Error);
    }
  }

  private async sendBatch(tokens: string[], payload: PushPayload) {
    const messages = tokens.map((to) => ({
      to,
      title: payload.title,
      body: payload.body,
      data: payload.data ?? {},
      sound: 'default',
      priority: 'high',
      channelId: 'default',
    }));

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (process.env.EXPO_ACCESS_TOKEN) {
      headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
    }

    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      throw new Error(`Expo respondió ${res.status}`);
    }
    const json = (await res.json()) as { data?: ExpoTicket[] };
    const tickets = json.data ?? [];

    // Los dispositivos desinstalados/sin permiso se desactivan para no insistir.
    const dead: string[] = [];
    tickets.forEach((ticket, index) => {
      if (ticket.status !== 'error') return;
      if (ticket.details?.error === 'DeviceNotRegistered') dead.push(tokens[index]);
      else this.logger.warn(`Push rechazado: ${ticket.message ?? ticket.details?.error ?? 'error desconocido'}`);
    });
    if (dead.length > 0) {
      await this.prisma.deviceToken.updateMany({
        where: { token: { in: dead } },
        data: { isActive: false },
      });
    }
  }
}
