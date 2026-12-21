import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { RedisService } from './redis/redis.service';

describe('AppController', () => {
  const build = async (db: () => Promise<unknown>, ping: () => Promise<string>) => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: PrismaService, useValue: { $queryRaw: db } },
        { provide: RedisService, useValue: { ping } },
      ],
    }).compile();
    return moduleRef.get(AppController);
  };

  it('reports both services as connected', async () => {
    const controller = await build(async () => [{ '?column?': 1 }], async () => 'PONG');
    const result = await controller.healthCheck();
    expect(result.status).toBe('ok');
    expect(result.services).toEqual({ database: 'connected', redis: 'connected' });
  });

  it('reports a failing service without throwing', async () => {
    const controller = await build(
      async () => {
        throw new Error('db down');
      },
      async () => 'PONG',
    );
    const result = await controller.healthCheck();
    expect(result.services).toEqual({ database: 'error', redis: 'connected' });
  });
});
