import { ListingExpiryService } from './listing-expiry.service';

const listing = (id: string, timezone = 'America/Sao_Paulo') => ({ id, title: 'Sofá', userId: 'u1', user: { language: 'es' }, cityRef: { timezone } });

function setup(listings: object[], claimed = 1) {
  const prisma: any = { listing: { findMany: jest.fn().mockResolvedValue(listings), updateMany: jest.fn().mockResolvedValue({ count: claimed }) } };
  const notifications = { create: jest.fn() };
  return { notifications, service: new ListingExpiryService(prisma, notifications as any) };
}

describe('ListingExpiryService', () => {
  const noon = new Date('2027-01-10T15:00:00Z'); // 12:00 en São Paulo

  it('avisa al dueño en su idioma', async () => {
    const { service, notifications } = setup([listing('l1')]);
    expect(await service.sendNotices(noon)).toBe(1);
    expect(notifications.create.mock.calls[0][0]).toMatchObject({ userId: 'u1', type: 'LISTING_UPDATE', title: 'Tu anuncio está por caducar', data: { listingId: 'l1' } });
  });

  it('no molesta de noche: espera a la mañana de la ciudad', async () => {
    const { service, notifications } = setup([listing('l1'), listing('l2', 'America/Rio_Branco')]);
    expect(await service.sendNotices(new Date('2027-01-10T12:30:00Z'))).toBe(1); // 9:30 y 7:30
    expect(notifications.create.mock.calls[0][0].data).toEqual({ listingId: 'l1' });
    expect(await service.sendNotices(new Date('2027-01-11T03:00:00Z'))).toBe(0);
  });

  it('si otro servidor ya lo marcó, no lo repite', async () => {
    const { service, notifications } = setup([listing('l1')], 0);
    expect(await service.sendNotices(noon)).toBe(0);
    expect(notifications.create).not.toHaveBeenCalled();
  });
});
