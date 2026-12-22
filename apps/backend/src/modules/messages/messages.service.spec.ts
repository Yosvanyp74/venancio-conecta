import { MessagesService } from './messages.service';

const SENDER = { id: 'u1', firstName: 'Ana', lastName: 'Silva', avatar: null };

function build(opts: { language?: string; notifyFails?: boolean } = {}) {
  const prisma = {
    user: { findUnique: jest.fn().mockResolvedValue({ id: 'u2', language: opts.language ?? 'pt' }) },
    message: {
      create: jest.fn().mockImplementation(async ({ data }) => ({
        id: 'm1',
        ...data,
        type: data.type,
        sender: SENDER,
        receiver: { id: data.receiverId },
      })),
    },
  };
  const notifications = {
    createOrReplaceUnread: opts.notifyFails
      ? jest.fn().mockRejectedValue(new Error('boom'))
      : jest.fn().mockResolvedValue({}),
  };
  const service = new MessagesService(prisma as any, {} as any, notifications as any);
  return { service, prisma, notifications };
}

describe('MessagesService.sendMessage → aviso', () => {
  it('avisa al destinatario con el nombre del remitente y el texto', async () => {
    const { service, notifications } = build();
    await service.sendMessage('u1', { receiverId: 'u2', content: 'Hola, ¿sigue disponible?' } as any);
    expect(notifications.createOrReplaceUnread).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u2',
        type: 'NEW_MESSAGE',
        title: 'Ana Silva',
        message: 'Hola, ¿sigue disponible?',
        actionUrl: '/messages/u1',
      }),
      'u1',
    );
  });

  it('recorta los textos largos', async () => {
    const { service, notifications } = build();
    await service.sendMessage('u1', { receiverId: 'u2', content: 'a'.repeat(300) } as any);
    const dto = notifications.createOrReplaceUnread.mock.calls[0][0];
    expect(dto.message).toHaveLength(140);
    expect(dto.message.endsWith('...')).toBe(true);
  });

  it('usa un texto genérico en el idioma del destinatario para los adjuntos', async () => {
    const pt = build({ language: 'pt' });
    await pt.service.sendMessage('u1', { receiverId: 'u2', content: 'x', type: 'IMAGE' } as any);
    expect(pt.notifications.createOrReplaceUnread.mock.calls[0][0].message).toBe('Enviou uma foto');

    const es = build({ language: 'es' });
    await es.service.sendMessage('u1', { receiverId: 'u2', content: 'x', type: 'IMAGE' } as any);
    expect(es.notifications.createOrReplaceUnread.mock.calls[0][0].message).toBe('Te envió una foto');
  });

  it('no avisa a quien se escribe a sí mismo', async () => {
    const { service, notifications } = build();
    await service.sendMessage('u2', { receiverId: 'u2', content: 'nota' } as any);
    expect(notifications.createOrReplaceUnread).not.toHaveBeenCalled();
  });

  it('el mensaje se envía aunque el aviso falle', async () => {
    const { service } = build({ notifyFails: true });
    await expect(service.sendMessage('u1', { receiverId: 'u2', content: 'hola' } as any)).resolves.toMatchObject({ id: 'm1' });
  });
});
