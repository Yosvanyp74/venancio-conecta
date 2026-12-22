import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { EventsService } from './events.service';

const HOUR = 60 * 60 * 1000;
const at = (hours: number) => new Date(Date.now() + hours * HOUR);

function setup(event: Record<string, unknown> = {}) {
  const prisma: any = {
    event: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'e1', status: 'PUBLISHED', maxAttendees: null, startDate: at(24), endDate: at(26),
        title: 'Feira', location: 'Praça', address: null, timezone: 'America/Sao_Paulo',
        business: { userId: 'dueño' }, _count: { rsvps: 3 }, ...event,
      }),
      findMany: jest.fn().mockResolvedValue([{ id: 'e1', currentAttendees: 0, _count: { rsvps: 3 } }]),
      count: jest.fn().mockResolvedValue(1),
      create: jest.fn().mockImplementation(({ data }) => data),
      update: jest.fn().mockImplementation(async ({ data }) => ({ ...(await prisma.event.findUnique()), ...data })),
    },
    business: { findFirst: jest.fn().mockResolvedValue({ id: 'b1', userId: 'dueño' }) },
    eventRsvp: {
      findMany: jest.fn().mockResolvedValue([
        { userId: 'ana', user: { language: 'es' } },
        { userId: 'joao', user: { language: 'pt' } },
      ]),
      findUnique: jest.fn().mockResolvedValue(null),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockImplementation(({ data }) => data),
    },
  };
  const cities = { cityFilterId: jest.fn().mockResolvedValue(null), cityIdForCreate: jest.fn().mockResolvedValue('c1') };
  const notifications = { createBulk: jest.fn().mockResolvedValue({}) };
  return { prisma, notifications, service: new EventsService(prisma, {} as any, cities as any, notifications as any) };
}

describe('EventsService', () => {
  it('cuenta los asistentes reales, en la lista y en el detalle', async () => {
    const { service } = setup();
    expect((await service.findById('e1')).currentAttendees).toBe(3);
    expect((await service.findAll()).data[0].currentAttendees).toBe(3);
  });

  it('dice si el usuario va o no', async () => {
    const { service, prisma } = setup();
    expect(await service.getMyRsvp('e1', 'u1')).toEqual({ status: null });
    prisma.eventRsvp.findUnique.mockResolvedValue({ status: 'GOING' });
    expect(await service.getMyRsvp('e1', 'u1')).toEqual({ status: 'GOING' });
  });

  it('no deja confirmar asistencia a un evento terminado, pero sí a uno en curso', async () => {
    const past = setup({ startDate: at(-5), endDate: at(-5) });
    await expect(past.service.rsvp('e1', 'u1', { status: 'GOING' })).rejects.toThrow(BadRequestException);
    const running = setup({ startDate: at(-1), endDate: at(-1) });
    await expect(running.service.rsvp('e1', 'u1', { status: 'GOING' })).resolves.toMatchObject({ status: 'GOING' });
  });

  it('aplica los filtros de próximos, fecha límite y gratis junto a la búsqueda', async () => {
    const { service, prisma } = setup();
    const before = at(48);
    (prisma as any).$queryRaw = jest.fn().mockResolvedValue([{ id: 'e1' }]);
    await service.findAll(1, 20, { search: 'feira', upcoming: true, startsBefore: before, isFree: true });
    const { where } = prisma.event.findMany.mock.calls[0][0];
    expect(where.id).toEqual({ in: ['e1'] }); // la búsqueda
    expect(where.AND[0].OR).toHaveLength(2); // que no haya terminado
    expect(where).toMatchObject({ startDate: { lte: before }, isFree: true });
  });

  it('avisa a los asistentes en su idioma al cancelar o al cambiar la hora', async () => {
    const { service, notifications } = setup();
    await service.update('e1', 'dueño', 'USER', { status: 'CANCELLED' });
    expect(notifications.createBulk).toHaveBeenCalledWith(['ana'], expect.objectContaining({ message: '«Feira» fue cancelado.' }));
    expect(notifications.createBulk).toHaveBeenCalledWith(['joao'], expect.objectContaining({ message: '"Feira" foi cancelado.' }));

    const moved = setup();
    await moved.service.update('e1', 'dueño', 'USER', { startDate: at(48).toISOString() });
    expect(moved.notifications.createBulk).toHaveBeenCalledTimes(2);
    const { startDate, endDate } = moved.prisma.event.update.mock.calls[0][0].data;
    expect(endDate.getTime() - startDate.getTime()).toBeCloseTo(2 * HOUR, -2); // conserva la duración
  });

  it('no avisa si solo cambia el texto', async () => {
    const { service, notifications } = setup();
    await service.update('e1', 'dueño', 'USER', { description: 'Otra descripción' });
    expect(notifications.createBulk).not.toHaveBeenCalled();
  });

  it('rechaza fechas pasadas, fines anteriores al inicio y eventos sin lugar', async () => {
    const { service } = setup();
    const base = { title: 'Feira', description: 'x', type: 'PUBLIC', location: 'Praça' };
    await expect(service.create('u', { ...base, startDate: at(-9).toISOString() })).rejects.toThrow('ya pasó');
    await expect(
      service.create('u', { ...base, startDate: at(9).toISOString(), endDate: at(8).toISOString() }),
    ).rejects.toThrow('antes de empezar');
    await expect(service.create('u', { ...base, location: '', startDate: at(9).toISOString() })).rejects.toThrow('lugar');
  });

  it('solo el dueño ve los eventos de su negocio', async () => {
    const { service } = setup();
    await expect(service.findForOwner('b1', { id: 'otro', role: 'USER' })).rejects.toThrow(ForbiddenException);
    expect((await service.findForOwner('b1', { id: 'dueño', role: 'USER' })).data[0].currentAttendees).toBe(3);
  });
});
