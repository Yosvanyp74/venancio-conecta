import { BadRequestException, ConflictException } from '@nestjs/common';
import { keywordMatches } from './alert-match';
import { AlertsService } from './alerts.service';

describe('keywordMatches', () => {
  it.each([
    ['vaga de vendedor', 'Contratamos vendedora com experiência'],
    ['vendedores', 'Vendedor externo'],
    ['caminhão', 'Vendo dois caminhões'],
    ['camion', 'Camión Mercedes'],
    ['camión', 'Vendo dos camiones'],
    ['colher fumo', 'Ajuda por dia: preciso de gente para colher fumo'],
    ['moto honda', 'Honda CG 160, motos revisadas'],
  ])('«%s» encuentra «%s»', (keyword, text) => expect(keywordMatches(keyword, text)).toBe(true));

  it.each([
    ['casa', 'Casaco de inverno'],
    ['carro', 'Carreta agrícola'],
    ['moto honda', 'Moto Yamaha'],
    ['vendedor', 'Vendo sofá'],
  ])('«%s» no se confunde con «%s»', (keyword, text) => expect(keywordMatches(keyword, text)).toBe(false));
});

const alert = (over: object) => ({
  userId: 'u1', keyword: null, categoryId: null, maxPrice: null, dailyOnly: false, user: { language: 'pt' }, ...over,
});

function setup(alerts: object[] = []) {
  const prisma: any = {
    notification: { findMany: jest.fn().mockResolvedValue([]) },
    savedAlert: { findMany: jest.fn().mockResolvedValue(alerts), create: jest.fn().mockImplementation(({ data }) => data) },
    job: { findUnique: jest.fn() },
    listing: { findUnique: jest.fn() },
  };
  const notifications = { createBulk: jest.fn().mockResolvedValue({}) };
  const cities = { cityIdForCreate: jest.fn().mockResolvedValue('c1') };
  return { prisma, notifications, service: new AlertsService(prisma, cities as any, notifications as any) };
}

describe('AlertsService', () => {
  it('avisa una vez por persona, en su idioma y sin contar a quien publica', async () => {
    const { service, prisma, notifications } = setup([
      alert({ keyword: 'fumo' }),
      alert({ dailyOnly: true }),
      alert({ userId: 'u2', keyword: 'tabaco', user: { language: 'es' } }),
      alert({ userId: 'u3', user: { language: 'es' } }),
    ]);
    prisma.job.findUnique.mockResolvedValue({ status: 'ACTIVE', type: 'DAILY', title: 'Colher fumo', description: '', userId: 'autor', cityId: 'c1', business: null });
    await service.notifyNewJob('j1');
    expect(prisma.savedAlert.findMany.mock.calls[0][0].where.userId).toEqual({ not: 'autor' });
    expect(notifications.createBulk.mock.calls.map(([users, n]) => [users, n.data])).toEqual([
      [['u3'], { jobId: 'j1' }],
      [['u1'], { jobId: 'j1' }],
    ]);
  });

  it('en anuncios respeta categoría (con subcategorías) y precio', async () => {
    const { service, prisma, notifications } = setup([
      alert({ userId: 'si', categoryId: 'vehiculos', maxPrice: '20000' }),
      alert({ userId: 'caro', categoryId: 'vehiculos', maxPrice: '10000' }),
      alert({ userId: 'otra', categoryId: 'casa' }),
    ]);
    prisma.listing.findUnique.mockResolvedValue({ status: 'ACTIVE', deletedAt: null, title: 'Gol', description: '', categoryId: 'coches', category: { parentId: 'vehiculos' }, price: '18000', userId: 'x', cityId: 'c1' });
    await service.notifyNewListing('l1');
    expect(notifications.createBulk).toHaveBeenCalledTimes(1);
    expect(notifications.createBulk.mock.calls[0][0]).toEqual(['si']);
  });

  it('no repite el aviso de un anuncio que se editó y se aprobó otra vez', async () => {
    const { service, prisma, notifications } = setup([alert({ userId: 'ya' }), alert({ userId: 'nuevo' })]);
    prisma.notification.findMany.mockResolvedValue([{ userId: 'ya' }]);
    prisma.listing.findUnique.mockResolvedValue({ status: 'ACTIVE', deletedAt: null, title: 'Gol', description: '', categoryId: 'c', category: {}, price: '1', userId: 'x', cityId: 'c1' });
    await service.notifyNewListing('l1');
    expect(notifications.createBulk.mock.calls.map(([users]) => users)).toEqual([['nuevo']]);
  });

  it('lo pendiente de aprobar no avisa y un fallo no tumba la publicación', async () => {
    const { service, prisma, notifications } = setup([alert({})]);
    prisma.listing.findUnique.mockResolvedValue({ status: 'PENDING_APPROVAL' });
    await service.notifyNewListing('l1');
    expect(notifications.createBulk).not.toHaveBeenCalled();
    jest.spyOn((service as any).logger, 'error').mockImplementation();
    prisma.job.findUnique.mockRejectedValue(new Error('bd'));
    await expect(service.notifyNewJob('j1')).resolves.toBeUndefined();
  });

  it('rechaza alertas vacías, repetidas o de más', async () => {
    const { service, prisma } = setup();
    await expect(service.create('u1', { kind: 'LISTING' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.create('u1', { kind: 'JOB', keyword: 'vaga de' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.create('u1', { kind: 'JOB' })).resolves.toMatchObject({ keyword: null, cityId: 'c1' });
    const saved = { kind: 'JOB', cityId: 'c1', keyword: 'Vendedor', categoryId: null, maxPrice: null, dailyOnly: false };
    prisma.savedAlert.findMany.mockResolvedValue([saved]);
    await expect(service.create('u1', { kind: 'JOB', keyword: 'vendedor' })).rejects.toBeInstanceOf(ConflictException);
    prisma.savedAlert.findMany.mockResolvedValue(Array(10).fill(saved));
    await expect(service.create('u1', { kind: 'JOB', keyword: 'pedreiro' })).rejects.toBeInstanceOf(BadRequestException);
  });
});
