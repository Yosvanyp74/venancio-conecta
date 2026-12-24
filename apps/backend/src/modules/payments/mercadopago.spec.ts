import { createHmac, randomBytes } from 'crypto';
import { addMonths } from '../monetization/monetization.config';
import { MercadoPagoClient, MercadoPagoError, orderAsPayment } from './mercadopago.client';
import { accessToken, validSignature } from './mercadopago.config';

const mockCredential = randomBytes(24).toString('hex');
jest.mock('./mercadopago.config', () => {
  const actual = jest.requireActual('./mercadopago.config');
  return { ...actual, accessToken: jest.fn((env?: object) => (env ? actual.accessToken(env) : mockCredential)) };
});

describe('firma de los avisos', () => {
  const key = randomBytes(16).toString('hex');
  const sign = (id: string) => createHmac('sha256', key).update(`id:${id};request-id:r1;ts:123;`).digest('hex');
  const input = { signature: `ts=123, v1=${sign('abc1')}`, requestId: 'r1', dataId: 'ABC1' };

  it('acepta la buena y compara el id en minúsculas', () => expect(validSignature(input, key)).toBe(true));
  it('rechaza otra clave, otro id, sin firma o sin clave', () => {
    expect(validSignature(input, 'otra')).toBe(false);
    expect(validSignature({ ...input, dataId: 'abc2' }, key)).toBe(false);
    expect(validSignature({ ...input, signature: 'ts=123,v1=zz' }, key)).toBe(false);
    expect(validSignature({ ...input, signature: undefined }, key)).toBe(false);
    expect(validSignature(input, null)).toBe(false);
  });
});

it('el valor de ejemplo no cuenta como credencial', () => {
  expect(accessToken({ MERCADOPAGO_ACCESS_TOKEN: 'your-mercadopago-token' })).toBeNull();
  expect(accessToken({})).toBeNull();
});

it('suma meses sin saltarse los cortos', () => {
  expect(addMonths(new Date('2027-01-31T12:00:00Z'), 1).toISOString()).toBe('2027-02-28T12:00:00.000Z');
  expect(addMonths(new Date('2026-12-24T12:00:00Z'), 1).toISOString()).toBe('2027-01-24T12:00:00.000Z');
});

describe('MercadoPagoClient', () => {
  const client = new MercadoPagoClient();
  const answer = (status: number, body: unknown) => jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }));
  afterEach(() => jest.restoreAllMocks());

  it('devuelve con una clave fija para no hacerlo dos veces', async () => {
    const fetched = answer(201, { id: 1 });
    await client.refund('77');
    const [url, init] = fetched.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.mercadopago.com/v1/payments/77/refunds');
    expect(init).toMatchObject({ method: 'POST', headers: { 'X-Idempotency-Key': 'refund-77' } });
    expect((init.headers as Record<string, string>).Authorization.endsWith(mockCredential)).toBe(true);
  });

  it('un cobro único se devuelve por su orden', async () => {
    const fetched = answer(201, { id: 'ORD77' });
    await client.refund('ORD77');
    const [url, init] = fetched.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.mercadopago.com/v1/orders/ORD77/refund');
    expect(init.body).toBeUndefined();
  });

  it('una orden sin respuesta se repite con la misma clave; una tarjeta rechazada devuelve su orden', async () => {
    const fetched = jest.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('sin red'));
    fetched.mockResolvedValueOnce(new Response(JSON.stringify({ id: 'ORD1' }), { status: 201 }));
    expect(await client.createOrder({}, 'pago-1')).toEqual({ id: 'ORD1' });
    expect(fetched.mock.calls.map(([, init]) => (init!.headers as Record<string, string>)['X-Idempotency-Key'])).toEqual(['pago-1', 'pago-1']);

    answer(402, { errors: [{ code: 'failed' }], data: { id: 'ORD2', status: 'failed' } });
    expect(await client.createOrder({}, 'pago-2')).toMatchObject({ id: 'ORD2', status: 'failed' });
    answer(400, { errors: [{ code: 'property_value' }] });
    await expect(client.createOrder({}, 'pago-3')).rejects.toMatchObject({ status: 400, message: 'property_value' });
  });

  it('lee una orden como un pago', () => {
    const order = { id: 'ORD1', status: 'processed', total_amount: '15.00', total_paid_amount: '15.00', transactions: { payments: [{ payment_method: { type: 'bank_transfer' } }] } };
    expect(orderAsPayment(order)).toMatchObject({ status: 'approved', transaction_amount: 15, currency_id: 'BRL', payment_type_id: 'bank_transfer' });
    expect(orderAsPayment({ ...order, status: 'algo_nuevo' }).status).toBe('pending');
  });

  it('convierte los fallos en MercadoPagoError', async () => {
    answer(404, { message: 'not found' });
    await expect(client.payment('1')).rejects.toMatchObject({ status: 404, message: 'not found' });
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('sin red'));
    await expect(client.payment('1')).rejects.toBeInstanceOf(MercadoPagoError);
  });
});
