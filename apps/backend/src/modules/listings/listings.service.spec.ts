import { BadRequestException } from '@nestjs/common';
import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';

describe('Publicaciones', () => {
  const setup = () => {
    const prisma = {
      listing: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        findUnique: jest.fn().mockResolvedValue({ id: 'l1', userId: 'dueno' }),
        update: jest.fn(),
      },
      favoriteListing: {
        findMany: jest.fn().mockResolvedValue([{ listingId: 'l1' }]),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
      },
      $transaction: jest.fn().mockResolvedValue([]),
    };
    const cities = { cityFilterId: jest.fn().mockResolvedValue(undefined) };
    const highlights = { active: jest.fn().mockResolvedValue(new Map()), mark: (rows: any[]) => rows };
    const service = new ListingsService(prisma as any, {} as any, {} as any, cities as any, { notifyNewListing: jest.fn() } as any, highlights as any);
    return { prisma, service, controller: new ListingsController(service) };
  };
  const whereOf = (prisma: any) => prisma.listing.findMany.mock.calls[0][0].where;

  it('«mis publicaciones» trae solo las del usuario, en cualquier estado', async () => {
    const { prisma, controller } = setup();
    await controller.getMine('u1');
    expect(whereOf(prisma)).toEqual({ userId: 'u1', deletedAt: null });
  });

  it('el listado público aplica los filtros userId y businessId', async () => {
    const { prisma, service } = setup();
    const findAll = jest.spyOn(service, 'findAll');
    const controller = new ListingsController(service);
    const none = undefined;
    await controller.findAll(none, none, none, none, none, none, none, none, none, none, 'u1', 'b1');
    expect(findAll).toHaveBeenCalled();
    expect(whereOf(prisma)).toMatchObject({ userId: 'u1', businessId: 'b1', status: 'ACTIVE' });
  });

  it('no deja guardar en favoritos una publicación propia', async () => {
    const { prisma, service } = setup();
    await expect(service.favorite('l1', 'dueno')).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    await service.favorite('l1', 'otro');
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('devuelve los ids de favoritos del usuario', async () => {
    const { service } = setup();
    await expect(service.getMyFavoriteIds('u1')).resolves.toEqual(['l1']);
  });
});
