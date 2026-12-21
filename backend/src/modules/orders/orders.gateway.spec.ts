import { OrdersGateway } from './orders.gateway';

const buildClient = (token?: unknown) => ({
  handshake: { auth: { token } },
  data: {} as Record<string, unknown>,
  join: jest.fn().mockResolvedValue(undefined),
  leave: jest.fn().mockResolvedValue(undefined),
  emit: jest.fn(),
  disconnect: jest.fn(),
});

describe('OrdersGateway', () => {
  let jwt: { verifyAsync: jest.Mock };
  let prisma: { user: { findUnique: jest.Mock }; business: { findFirst: jest.Mock } };
  let gateway: OrdersGateway;

  beforeEach(() => {
    jwt = { verifyAsync: jest.fn() };
    prisma = { user: { findUnique: jest.fn() }, business: { findFirst: jest.fn() } };
    const config = { get: jest.fn().mockReturnValue('secret') };
    gateway = new OrdersGateway(jwt as never, config as never, prisma as never);
  });

  describe('authentication', () => {
    it('stores the user and joins their own room', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'u1' });
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', role: 'USER', deletedAt: null });
      const client = buildClient('good-token');

      await gateway.authenticate(client as never);
      await gateway.handleConnection(client as never);

      expect(jwt.verifyAsync).toHaveBeenCalledWith('good-token', { secret: 'secret' });
      expect(client.data.user).toEqual({ id: 'u1', role: 'USER' });
      expect(client.join).toHaveBeenCalledWith('user:u1');
    });

    it.each([
      ['no token', undefined],
      ['a non-string token', 123],
    ])('rejects a client with %s', async (_label, token) => {
      await expect(gateway.authenticate(buildClient(token) as never)).rejects.toThrow();
    });

    it('rejects an invalid or expired token', async () => {
      jwt.verifyAsync.mockRejectedValue(new Error('jwt expired'));
      await expect(gateway.authenticate(buildClient('expired') as never)).rejects.toThrow('jwt expired');
    });

    it('rejects when the user was deleted', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'u1' });
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', role: 'USER', deletedAt: new Date() });
      await expect(gateway.authenticate(buildClient('token') as never)).rejects.toThrow();
    });

    it('does not join any room when authentication did not run', async () => {
      const client = buildClient('x');
      await gateway.handleConnection(client as never);
      expect(client.join).not.toHaveBeenCalled();
    });

    it('registers a middleware that answers "unauthorized" to the client', async () => {
      let middleware!: (c: unknown, next: (err?: Error) => void) => Promise<void>;
      gateway.afterInit({ use: (fn: typeof middleware) => (middleware = fn) } as never);

      const next = jest.fn();
      await middleware(buildClient(undefined), next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'unauthorized' }));

      jwt.verifyAsync.mockResolvedValue({ sub: 'u1' });
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', role: 'USER', deletedAt: null });
      const okNext = jest.fn();
      await middleware(buildClient('good'), okNext);
      expect(okNext).toHaveBeenCalledWith();
    });
  });

  describe('business subscription', () => {
    const connected = () => {
      const client = buildClient('t');
      client.data.user = { id: 'owner', role: 'BUSINESS' };
      return client;
    };

    it('lets the owner join the business room', async () => {
      prisma.business.findFirst.mockResolvedValue({ id: 'biz-1', userId: 'owner' });
      const client = connected();
      await expect(gateway.subscribeBusiness(client as never, 'biz-1')).resolves.toEqual({ ok: true });
      expect(client.join).toHaveBeenCalledWith('business:biz-1');
    });

    it("refuses someone else's business", async () => {
      prisma.business.findFirst.mockResolvedValue({ id: 'biz-1', userId: 'another-owner' });
      const client = connected();
      await expect(gateway.subscribeBusiness(client as never, 'biz-1')).resolves.toEqual({ ok: false });
      expect(client.join).not.toHaveBeenCalled();
    });

    it('refuses unauthenticated sockets and bad payloads', async () => {
      await expect(gateway.subscribeBusiness(buildClient() as never, 'biz-1')).resolves.toEqual({ ok: false });
      await expect(gateway.subscribeBusiness(connected() as never, 42 as never)).resolves.toEqual({ ok: false });
    });
  });

  describe('emitting', () => {
    it('sends events to the right rooms', () => {
      const emit = jest.fn();
      const to = jest.fn().mockReturnValue({ emit });
      gateway.server = { to } as never;
      const payload = { orderId: 'o1', number: 1001, status: 'CONFIRMED' };

      gateway.emitToBusiness('biz-1', 'order:new', payload);
      gateway.emitToUser('u1', 'order:updated', payload);

      expect(to).toHaveBeenNthCalledWith(1, 'business:biz-1');
      expect(to).toHaveBeenNthCalledWith(2, 'user:u1');
      expect(emit).toHaveBeenNthCalledWith(1, 'order:new', payload);
      expect(emit).toHaveBeenNthCalledWith(2, 'order:updated', payload);
    });

    it('never throws if the socket server fails', () => {
      gateway.server = {
        to: () => {
          throw new Error('boom');
        },
      } as never;
      expect(() => gateway.emitToUser('u1', 'order:updated', { orderId: 'o', number: 1, status: 'X' })).not.toThrow();
    });
  });
});
