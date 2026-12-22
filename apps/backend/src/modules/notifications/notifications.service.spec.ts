import { NotificationsService } from './notifications.service';

const dto = { userId: 'u2', type: 'NEW_MESSAGE', title: 'Ana', message: 'Hola', actionUrl: '/messages/u1', data: {} };

function build(existing: { id: string } | null) {
  const prisma = {
    notification: {
      findFirst: jest.fn().mockResolvedValue(existing),
      create: jest.fn().mockResolvedValue({ id: 'n-new' }),
      update: jest.fn().mockResolvedValue({ id: 'n-old' }),
    },
  };
  const push = { sendToUser: jest.fn().mockResolvedValue(undefined) };
  return { service: new NotificationsService(prisma as any, push as any), prisma, push };
}

describe('NotificationsService.createOrReplaceUnread', () => {
  it('crea el aviso la primera vez y manda push', async () => {
    const { service, prisma, push } = build(null);
    await service.createOrReplaceUnread(dto, 'u1');
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: 'u2', data: { senderId: 'u1' } }),
    });
    expect(push.sendToUser).toHaveBeenCalledTimes(1);
  });

  it('actualiza el aviso sin leer del mismo remitente en vez de duplicarlo, y manda push', async () => {
    const { service, prisma, push } = build({ id: 'n-old' });
    await service.createOrReplaceUnread({ ...dto, message: 'Segundo mensaje' }, 'u1');
    expect(prisma.notification.create).not.toHaveBeenCalled();
    expect(prisma.notification.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'n-old' }, data: expect.objectContaining({ message: 'Segundo mensaje' }) }),
    );
    expect(push.sendToUser).toHaveBeenCalledWith('u2', expect.objectContaining({ body: 'Segundo mensaje' }));
  });

  it('solo agrupa avisos sin leer del mismo remitente', async () => {
    const { service, prisma } = build(null);
    await service.createOrReplaceUnread(dto, 'u1');
    expect(prisma.notification.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: 'u2', isRead: false, data: { path: ['senderId'], equals: 'u1' } }),
      }),
    );
  });
});
