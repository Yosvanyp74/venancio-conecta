import { BadRequestException } from '@nestjs/common';
import { EventsService } from './events.service';

const HOUR = 60 * 60 * 1000;
const at = (hours: number) => new Date(Date.now() + hours * HOUR);

function setup(event: Record<string, unknown> = {}) {
  const prisma = {
    event: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'e1', status: 'PUBLISHED', maxAttendees: null, startDate: at(24), endDate: at(26), _count: { rsvps: 3 }, ...event,
      }),
      findMany: jest.fn().mockResolvedValue([{ id: 'e1', currentAttendees: 0, _count: { rsvps: 3 } }]),
      count: jest.fn().mockResolvedValue(1),
    },
    eventRsvp: {
      findUnique: jest.fn().mockResolvedValue(null),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockImplementation(({ data }) => data),
    },
  };
  const cities = { cityFilterId: jest.fn().mockResolvedValue(null) };
  return { prisma, service: new EventsService(prisma as any, {} as any, cities as any) };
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
    await service.findAll(1, 20, { search: 'feira', upcoming: true, startsBefore: before, isFree: true });
    const { where } = prisma.event.findMany.mock.calls[0][0];
    expect(where.OR).toHaveLength(2); // la búsqueda
    expect(where.AND[0].OR).toHaveLength(2); // que no haya terminado
    expect(where).toMatchObject({ startDate: { lte: before }, isFree: true });
  });
});
