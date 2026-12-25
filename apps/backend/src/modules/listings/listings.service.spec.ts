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

  describe('editar', () => {
    const saved = {
      id: 'l1', userId: 'dueno', status: 'ACTIVE', title: 'Gol', description: 'Bueno', categoryId: 'c', cityId: null, neighborhood: 'Centro',
      city: null, state: null, attributes: null, expiresAt: null,
      images: [{ id: 'i1', url: '/uploads/listings/a.webp', thumbnail: null }, { id: 'i2', url: 'https://x/b.jpg', thumbnail: null }],
    };
    const edit = (autoApproveListings = true) => {
      const prisma: any = {
        listing: { findUnique: jest.fn().mockResolvedValue(saved), update: jest.fn().mockImplementation(({ data }) => ({ ...saved, ...data, category: {} })) },
        // La foto que se quita la usa otro: no se borra ningún archivo.
        $queryRaw: jest.fn().mockResolvedValue([1]),
      };
      const cities = { assertNeighborhood: jest.fn() };
      const settings = { getPlatformSettings: jest.fn().mockResolvedValue({ autoApproveListings, maxImagesPerListing: 3 }) };
      const service = new ListingsService(prisma, {} as any, settings as any, cities as any, {} as any, {} as any);
      const run = async (dto: any, user = 'dueno', role = 'USER') => {
        await service.update('l1', user, role, dto);
        return prisma.listing.update.mock.calls[0][0].data;
      };
      return { prisma, cities, run };
    };

    it('ordena, añade y quita fotos', async () => {
      const { run, prisma } = edit();
      expect((await run({ imageUrls: ['https://x/b.jpg', '/uploads/listings/n.webp'] })).images).toMatchObject({
        deleteMany: { id: { in: ['i1'] } },
        update: [{ where: { id: 'i2' }, data: { order: 0 } }],
        create: [{ url: '/uploads/listings/n.webp', order: 1 }],
      });
      expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    });

    it('sin lista de fotos no las toca, y no admite más del máximo', async () => {
      expect(await edit().run({ price: 5 })).toEqual({ price: 5 });
      await expect(edit().run({ imageUrls: ['1', '2', '3', '4'] })).rejects.toBeInstanceOf(BadRequestException);
    });

    it('con revisión previa vuelve a revisarse si cambia el contenido, no el precio', async () => {
      expect((await edit(false).run({ title: 'Otro' })).status).toBe('PENDING_APPROVAL');
      expect((await edit(false).run({ imageUrls: ['https://x/nueva.jpg'], status: 'ACTIVE' })).status).toBe('PENDING_APPROVAL');
      expect((await edit(false).run({ title: 'Gol', price: 5, imageUrls: ['https://x/b.jpg'] })).status).toBeUndefined();
      expect((await edit(false).run({ title: 'Otro' }, 'admin', 'ADMIN')).status).toBeUndefined();
      expect((await edit(true).run({ title: 'Otro' })).status).toBeUndefined();
    });

    it('solo comprueba el barrio si cambia y no deja editar lo ajeno', async () => {
      const { run, cities } = edit();
      await run({ neighborhood: 'Centro' });
      expect(cities.assertNeighborhood).not.toHaveBeenCalled();
      await expect(edit().run({ title: 'x' }, 'otro')).rejects.toThrow('permisos');
    });

    it('se marca como vendido y se repone, pero no si está en revisión', async () => {
      expect((await edit().run({ status: 'SOLD' })).status).toBe('SOLD');
      const { run, prisma } = edit();
      prisma.listing.findUnique.mockResolvedValue({ ...saved, status: 'SOLD', expiresAt: new Date(0) });
      expect((await run({ status: 'ACTIVE' })).expiresAt.getTime()).toBeGreaterThan(Date.now());
      const pending = edit();
      pending.prisma.listing.findUnique.mockResolvedValue({ ...saved, status: 'PENDING_APPROVAL' });
      await expect(pending.run({ status: 'SOLD' })).rejects.toThrow('aprobada');
    });

    it('una rechazada vuelve a revisión al editarla, aunque se publique sin revisar', async () => {
      const { run, prisma } = edit(true);
      prisma.listing.findUnique.mockResolvedValue({ ...saved, status: 'REJECTED' });
      expect((await run({ price: 5 })).status).toBe('PENDING_APPROVAL');
      await expect(run({ status: 'ACTIVE' })).rejects.toThrow('aprobada');
    });
  });

  it('lo que no está aprobado solo lo ven su dueño y el equipo', async () => {
    const { prisma, service } = setup();
    for (const status of ['PENDING_APPROVAL', 'REJECTED']) {
      prisma.listing.findUnique.mockResolvedValue({ id: 'l1', userId: 'dueno', status, category: {} });
      await expect(service.findById('l1')).rejects.toThrow('no encontrada');
      await expect(service.findById('l1', 'pt', { id: 'otro', role: 'USER' })).rejects.toThrow('no encontrada');
      await expect(service.findById('l1', 'pt', null)).rejects.toThrow('Unauthorized');
      expect(await service.findById('l1', 'pt', { id: 'dueno', role: 'USER' })).toMatchObject({ status });
      expect(await service.findById('l1', 'pt', { id: 'x', role: 'MODERATOR' })).toMatchObject({ status });
    }
  });

  describe('borrar', () => {
    const remove = async (reports: number, user = 'dueno', role = 'USER') => {
      const prisma: any = {
        listing: { findUnique: jest.fn().mockResolvedValue({ id: 'l1', userId: 'dueno', images: [{ url: '/uploads/listings/a.webp', thumbnail: null }] }), update: jest.fn() },
        report: { count: jest.fn().mockResolvedValue(reports), updateMany: jest.fn() },
        $queryRaw: jest.fn().mockResolvedValue([1]),
      };
      await new ListingsService(prisma, {} as any, {} as any, {} as any, {} as any, {} as any).remove('l1', user, role);
      return prisma;
    };

    it('quita también las fotos, salvo si hay una denuncia sin resolver', async () => {
      const prisma = await remove(0);
      expect(prisma.listing.update.mock.calls[0][0].data).toEqual({ deletedAt: expect.any(Date), images: { deleteMany: {} } });
      expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
      const reported = await remove(1);
      expect(reported.listing.update.mock.calls[0][0].data).toEqual({ deletedAt: expect.any(Date) });
      expect(reported.$queryRaw).not.toHaveBeenCalled();
    });

    it('si lo borra el equipo, sus denuncias quedan resueltas', async () => {
      const prisma = await remove(0, 'mod', 'MODERATOR');
      expect(prisma.report.updateMany.mock.calls[0][0]).toMatchObject({ where: { listingId: 'l1' }, data: { status: 'RESOLVED', resolvedBy: 'mod' } });
      expect((await remove(1)).report.updateMany).not.toHaveBeenCalled();
    });

    it('no deja borrar lo ajeno', async () => {
      await expect(remove(0, 'otro')).rejects.toThrow('permisos');
    });
  });
});
