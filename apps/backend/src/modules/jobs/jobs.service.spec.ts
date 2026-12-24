import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { addDaysToKey, dayKeyInTz } from '../../common/utils/timezone';
import { JobsService } from './jobs.service';

const TZ = 'America/Sao_Paulo';
const day = (n: number) => addDaysToKey(dayKeyInTz(new Date(), TZ), n);
const dto = (over = {}) => ({
  title: 'Coger fumo', description: 'Zafra', startDate: day(2), endDate: day(6), positions: 2, dailyPay: 150, location: 'Linha Travessa', ...over,
});

function setup(job: Record<string, unknown> = {}, open = 0, accepted = 0) {
  const stored = {
    id: 'j1', type: 'DAILY', title: 'Coger fumo', status: 'ACTIVE', userId: 'campesino', cityId: 'c1', positions: 2,
    startDate: new Date(), expiresAt: new Date(Date.now() + 1e8), business: null, user: { language: 'es' }, ...job,
  };
  const prisma: any = {
    city: { findUnique: jest.fn().mockResolvedValue({ timezone: TZ }) },
    job: {
      count: jest.fn().mockResolvedValue(open),
      findUnique: jest.fn().mockResolvedValue(stored),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockImplementation(({ data }) => data),
      update: jest.fn().mockImplementation(({ data }) => data),
      updateMany: jest.fn(),
    },
    jobApplication: {
      findUnique: jest.fn().mockImplementation(({ where }) =>
        where.id ? { id: 'a1', jobId: 'j1', userId: 'ana', status: 'PENDING', job: stored, user: { language: 'pt' } } : null),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(accepted),
      create: jest.fn().mockResolvedValue({ user: { firstName: 'Ana', lastName: 'Silva' } }),
      update: jest.fn().mockResolvedValue({}),
    },
  };
  const cities = { cityFilterId: jest.fn().mockResolvedValue('c1'), cityIdForCreate: jest.fn().mockResolvedValue('c1') };
  const notifications = { create: jest.fn().mockResolvedValue({}) };
  const highlights = { active: jest.fn().mockResolvedValue(new Map()), mark: (rows: any[]) => rows };
  return { prisma, notifications, service: new JobsService(prisma, {} as any, cities as any, notifications as any, { notifyNewJob: jest.fn() } as any, highlights as any) };
}

describe('JobsService · trabajos por días', () => {
  it('lo publica una persona sin negocio y vence al terminar el último día', async () => {
    const { service } = setup();
    const job: any = await service.createDayJob('campesino', dto());
    expect(job).toMatchObject({ type: 'DAILY', userId: 'campesino', cityId: 'c1', salaryMin: 150, salaryPeriod: 'DAY' });
    expect(job.businessId).toBeUndefined();
    expect(dayKeyInTz(job.startDate, TZ)).toBe(day(2));
    expect(dayKeyInTz(job.endDate, TZ)).toBe(day(6));
    expect(dayKeyInTz(new Date(job.expiresAt.getTime() - 1), TZ)).toBe(day(6));
    expect(dayKeyInTz(job.expiresAt, TZ)).toBe(day(7));
  });

  it('admite un solo día, incluso hoy, pero no fechas pasadas, al revés o interminables', async () => {
    const { service } = setup();
    await expect(service.createDayJob('u', dto({ startDate: day(0), endDate: day(0) }))).resolves.toBeDefined();
    for (const bad of [{ startDate: day(-1) }, { startDate: day(5), endDate: day(4) }, { endDate: day(400) }]) {
      await expect(service.createDayJob('u', dto(bad))).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('limita los trabajos abiertos por persona', async () => {
    const { service, prisma } = setup({}, 3);
    await expect(service.createDayJob('u', dto())).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.job.create).not.toHaveBeenCalled();
  });

  it('solo quien lo publicó lo edita, y no reabre uno vencido sin fechas nuevas', async () => {
    const { service } = setup({ expiresAt: new Date(Date.now() - 1) });
    await expect(service.updateDayJob('j1', 'otro', dto())).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.setDayJobOpen('j1', 'campesino', true)).rejects.toBeInstanceOf(BadRequestException);
    expect(await service.updateDayJob('j1', 'campesino', dto())).toMatchObject({ status: 'ACTIVE' });
  });

  it('avisa a quien lo publicó, en su idioma, cuando alguien se interesa', async () => {
    const { service, notifications } = setup();
    await service.apply('j1', 'ana', {});
    expect(notifications.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'campesino', message: 'Ana Silva está interesado en «Coger fumo».', data: expect.objectContaining({ audience: 'owner' }),
    }));
  });

  it('no admite interés en uno propio ni en uno vencido', async () => {
    await expect(setup().service.apply('j1', 'campesino', {})).rejects.toBeInstanceOf(BadRequestException);
    await expect(setup({ expiresAt: new Date(0) }).service.apply('j1', 'ana', {})).rejects.toBeInstanceOf(ConflictException);
  });

  it('se cierra al completar las personas y avisa al aceptado', async () => {
    const half = setup({}, 0, 1);
    await half.service.updateApplicationStatus('a1', 'campesino', { status: 'ACCEPTED' });
    expect(half.prisma.job.updateMany).not.toHaveBeenCalled();
    const full = setup({}, 0, 2);
    await full.service.updateApplicationStatus('a1', 'campesino', { status: 'ACCEPTED' });
    expect(full.prisma.job.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'FILLED' } }));
    expect(full.notifications.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 'ana', title: 'Você foi aceito!' }));
  });

  it('no da correo ni teléfono de los interesados, y los ve solo quien lo publicó', async () => {
    const { service, prisma } = setup();
    await service.getApplications('j1', 'campesino');
    const { select } = prisma.jobApplication.findMany.mock.calls[0][0].include.user;
    expect(select).not.toHaveProperty('phone');
    expect(select).not.toHaveProperty('email');
    await expect(service.getApplications('j1', 'ana')).rejects.toBeInstanceOf(ForbiddenException);
  });
});
