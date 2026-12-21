import { BadRequestException } from '@nestjs/common';
import { PushService } from './push.service';

const TOKEN_A = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';
const TOKEN_B = 'ExponentPushToken[bbbbbbbbbbbbbbbbbbbbbb]';

function build(overrides: { pushNotifications?: boolean; tokens?: string[] } = {}) {
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue({ pushNotifications: overrides.pushNotifications ?? true }),
    },
    deviceToken: {
      findMany: jest.fn().mockResolvedValue((overrides.tokens ?? [TOKEN_A]).map((token) => ({ token }))),
      upsert: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  return { service: new PushService(prisma as any), prisma };
}

function mockExpo(tickets: unknown[], ok = true) {
  const fetchMock = jest.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 500,
    json: async () => ({ data: tickets }),
  });
  (global as any).fetch = fetchMock;
  return fetchMock;
}

describe('PushService', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    (global as any).fetch = realFetch;
    delete process.env.EXPO_ACCESS_TOKEN;
  });

  describe('registerDevice', () => {
    it('guarda el token (upsert) y lo reasigna al usuario actual', async () => {
      const { service, prisma } = build();
      await service.registerDevice('u1', TOKEN_A, 'ios');
      expect(prisma.deviceToken.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { token: TOKEN_A },
          update: expect.objectContaining({ userId: 'u1', isActive: true }),
        }),
      );
    });

    it('rechaza un token que no es de Expo', async () => {
      const { service, prisma } = build();
      await expect(service.registerDevice('u1', 'abc', 'ios')).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.deviceToken.upsert).not.toHaveBeenCalled();
    });
  });

  describe('unregisterDevice', () => {
    it('desactiva solo el token de ese usuario', async () => {
      const { service, prisma } = build();
      await service.unregisterDevice('u1', TOKEN_A);
      expect(prisma.deviceToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', token: TOKEN_A },
        data: { isActive: false },
      });
    });
  });

  describe('sendToUser', () => {
    it('envía el mensaje a cada dispositivo activo', async () => {
      const { service } = build({ tokens: [TOKEN_A, TOKEN_B] });
      const fetchMock = mockExpo([{ status: 'ok' }, { status: 'ok' }]);
      await service.sendToUser('u1', { title: 'Nuevo pedido #1', body: 'Hola', data: { orderId: 'o1' } });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('https://exp.host/--/api/v2/push/send');
      const body = JSON.parse(init.body);
      expect(body).toHaveLength(2);
      expect(body[0]).toMatchObject({ to: TOKEN_A, title: 'Nuevo pedido #1', body: 'Hola', data: { orderId: 'o1' } });
      expect(init.headers.Authorization).toBeUndefined();
    });

    it('usa el access token de Expo si está configurado', async () => {
      process.env.EXPO_ACCESS_TOKEN = 'secreto-de-prueba';
      const { service } = build();
      const fetchMock = mockExpo([{ status: 'ok' }]);
      await service.sendToUser('u1', { title: 't', body: 'b' });
      expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer secreto-de-prueba');
    });

    it('no envía si el usuario desactivó las notificaciones push', async () => {
      const { service } = build({ pushNotifications: false });
      const fetchMock = mockExpo([]);
      await service.sendToUser('u1', { title: 't', body: 'b' });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('no envía si no hay dispositivos', async () => {
      const { service } = build({ tokens: [] });
      const fetchMock = mockExpo([]);
      await service.sendToUser('u1', { title: 't', body: 'b' });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('desactiva los dispositivos que Expo marca como DeviceNotRegistered', async () => {
      const { service, prisma } = build({ tokens: [TOKEN_A, TOKEN_B] });
      mockExpo([{ status: 'ok' }, { status: 'error', message: 'x', details: { error: 'DeviceNotRegistered' } }]);
      await service.sendToUser('u1', { title: 't', body: 'b' });
      expect(prisma.deviceToken.updateMany).toHaveBeenCalledWith({
        where: { token: { in: [TOKEN_B] } },
        data: { isActive: false },
      });
    });

    it('no lanza si Expo falla o la red cae', async () => {
      const { service } = build();
      mockExpo([], false);
      await expect(service.sendToUser('u1', { title: 't', body: 'b' })).resolves.toBeUndefined();
      (global as any).fetch = jest.fn().mockRejectedValue(new Error('sin red'));
      await expect(service.sendToUser('u1', { title: 't', body: 'b' })).resolves.toBeUndefined();
    });
  });
});
