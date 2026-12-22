import { BadRequestException } from '@nestjs/common';
import { UtilitiesService } from './utilities.service';

function setup(timezone = 'America/Sao_Paulo') {
  const prisma: any = {
    city: { findUnique: jest.fn().mockResolvedValue({ timezone }) },
    pharmacy: { findUnique: jest.fn().mockResolvedValue({ id: 'f1', city: { timezone } }) },
    pharmacyDuty: { createMany: jest.fn().mockImplementation(({ data }) => ({ count: data.length })) },
    busRoute: { create: jest.fn().mockImplementation(({ data }) => data) },
  };
  return { prisma, service: new UtilitiesService(prisma, {} as any) };
}
const created = (prisma: any) =>
  prisma.pharmacyDuty.createMany.mock.calls[0][0].data.map((d: any) => [d.startsAt.toISOString(), d.endsAt.toISOString()]);

describe('UtilitiesService', () => {
  it('guarda la guardia en la hora de la ciudad, también de noche', async () => {
    const { service, prisma } = setup();
    await service.createDuties({ pharmacyId: 'f1', startsAt: '2027-01-10T20:00', endsAt: '2027-01-11T08:00' });
    expect(created(prisma)).toEqual([['2027-01-10T23:00:00.000Z', '2027-01-11T11:00:00.000Z']]);
    const manaus = setup('America/Manaus');
    await manaus.service.createDuties({ pharmacyId: 'f1', startsAt: '2027-01-10T20:00', endsAt: '2027-01-11T08:00' });
    expect(created(manaus.prisma)[0][0]).toBe('2027-01-11T00:00:00.000Z');
  });

  it('repite la guardia y cruza de mes sin perder días', async () => {
    const { service, prisma } = setup();
    expect(await service.createDuties({ pharmacyId: 'f1', startsAt: '2027-01-30T08:00', endsAt: '2027-02-06T08:00', times: 3, everyDays: 28 })).toEqual({ created: 3 });
    expect(created(prisma).map((d: string[]) => d[0].slice(0, 10))).toEqual(['2027-01-30', '2027-02-27', '2027-03-27']);
    expect(prisma.pharmacyDuty.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
  });

  it('rechaza guardias al revés o demasiado largas', async () => {
    const { service } = setup();
    for (const endsAt of ['2027-01-10T08:00', '2027-01-09T08:00', '2027-03-10T08:00']) {
      await expect(service.createDuties({ pharmacyId: 'f1', startsAt: '2027-01-10T08:00', endsAt })).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('ordena las salidas y quita las repetidas', async () => {
    const { service } = setup();
    const route: any = await service.createRoute({
      cityId: 'c1', origin: 'A', destination: 'B', weekdays: ['18:00', '07:00', '18:00'], saturdays: [], sundays: ['09:30'],
    });
    expect(route.weekdays).toEqual(['07:00', '18:00']);
  });
});
