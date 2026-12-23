import { UsersController } from './users.controller';

describe('GET /users/:id', () => {
  const full = {
    id: 'u1', firstName: 'Ana', avatar: null, email: 'ana@x.com', phone: '51999', status: 'ACTIVE', role: 'USER',
  };
  const controller = new UsersController({ findById: jest.fn().mockResolvedValue(full) } as any, {} as any);

  it('no entrega email, teléfono ni estado de otra persona', async () => {
    const seen = await controller.findById('u1', 'otro', 'USER');
    expect(seen).toEqual({ id: 'u1', firstName: 'Ana', avatar: null });
    expect(await controller.findById('u1')).toEqual(seen); // visitante sin cuenta
  });

  it('entrega todo al propio usuario y a los administradores', async () => {
    expect(await controller.findById('u1', 'u1', 'USER')).toEqual(full);
    expect(await controller.findById('u1', 'otro', 'ADMIN')).toEqual(full);
    expect(await controller.findById('u1', 'otro', 'MODERATOR')).toEqual(full);
  });
});
