/**
 * Cobros de principio a fin contra una base de datos de prueba, con un Mercado Pago simulado: no usa credenciales ni sale a internet.
 * Escribe y borra datos: solo corre si el nombre de la base acaba en `_tmp` (con migraciones y seed aplicados).
 */
import { createHmac, randomBytes, randomUUID } from 'crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { MercadoPagoClient, MercadoPagoError } from '../src/modules/payments/mercadopago.client';
import { PaymentsWatchService } from '../src/modules/payments/payments-watch.service';
import { PrismaService } from '../src/prisma/prisma.service';

const mockSigningKey = randomBytes(24).toString('hex');
jest.mock('../src/modules/payments/mercadopago.config', () => ({
  ...jest.requireActual('../src/modules/payments/mercadopago.config'),
  paymentsConnected: () => true,
  webhookSecret: () => mockSigningKey,
}));
jest.setTimeout(60_000);

const DAY = 864e5;

/** Contesta como la API de Mercado Pago: órdenes para los cobros únicos y suscripciones con sus pagos. */
class FakeMercadoPago extends MercadoPagoClient {
  down = false;
  /** Cómo termina el próximo cobro con tarjeta. */
  card = 'processed';
  orders: Record<string, any> = {};
  payments: Record<string, any> = {};
  subscriptions: Record<string, any> = {};
  charges: Record<string, any> = {};
  refunds: string[] = [];
  private keys: Record<string, any> = {};
  private next = 1000;

  // Lo que hace quien paga.
  last = (reference: string) => Object.values(this.orders).filter((o) => o.external_reference === reference).pop();
  paid(reference: string, amount?: number) {
    const order = this.last(reference);
    return Object.assign(order, { status: 'processed', status_detail: 'accredited', total_paid_amount: (amount ?? Number(order.total_amount)).toFixed(2) });
  }
  duplicate(reference: string) {
    const id = `ORD${++this.next}`;
    return (this.orders[id] = { ...this.last(reference), id });
  }
  collect(subscription: string, amount: number) {
    const id = String(++this.next);
    this.payments[id] = { id, status: 'approved', external_reference: this.subscriptions[subscription].external_reference, transaction_amount: amount, currency_id: 'BRL', payment_type_id: 'credit_card', date_approved: null };
    const charge = String(++this.next);
    return (this.charges[charge] = { id: charge, preapproval_id: subscription, payment: { id } });
  }

  protected async request<T>(method: string, path: string, body?: any, key?: string): Promise<T> {
    if (this.down) throw new MercadoPagoError(500, 'caído');
    const [, version, id, action] = /^(\/v1\/orders|\/v1\/payments|\/preapproval|\/authorized_payments)(?:\/([^/?]+))?(?:\/(\w+))?/.exec(path)!;
    const answer = (value: any) => {
      if (!value) throw new MercadoPagoError(404, 'no existe');
      return structuredClone(value) as T;
    };
    if (version === '/v1/orders' && !id) return answer(this.create(body, key!));
    if (version === '/v1/orders' || version === '/v1/payments') {
      const item = (version === '/v1/orders' ? this.orders : this.payments)[id];
      if (action === 'cancel') {
        if (item.status !== 'action_required') throw new MercadoPagoError(409, 'cannot_cancel_order');
        item.status = 'canceled';
      } else if (action && !this.refunds.includes(id)) {
        if (!['processed', 'approved'].includes(item.status)) throw new MercadoPagoError(409, 'cannot_refund_order');
        item.status = 'refunded';
        this.refunds.push(id);
      }
      return answer(item);
    }
    if (version === '/preapproval') {
      if (method === 'POST') {
        const created = `sub${++this.next}`;
        this.subscriptions[created] = { ...body, id: created, status: 'pending', init_point: `https://pago.example.test/${created}` };
        return answer(this.subscriptions[created]);
      }
      return answer(Object.assign(this.subscriptions[id], method === 'PUT' ? body : {}));
    }
    if (id !== 'search') return answer(this.charges[id]);
    const wanted = new URL(path, 'https://x.test').searchParams.get('preapproval_id');
    return answer({ results: Object.values(this.charges).filter((c) => c.preapproval_id === wanted) });
  }

  private create(body: any, key: string) {
    if (this.keys[key]) return this.keys[key];
    const [asked] = body.transactions.payments;
    const pix = asked.payment_method.id === 'pix';
    const status = pix ? 'action_required' : this.card;
    const id = `ORD${++this.next}`;
    const payment_method = { ...asked.payment_method, ...(pix ? { qr_code: `pix-${id}`, qr_code_base64: 'aW1n' } : {}) };
    const order = { ...body, key, id, status, transactions: { payments: [{ ...asked, status, payment_method }] } };
    this.orders[id] = this.keys[key] = order;
    if (status === 'failed') throw new MercadoPagoError(402, 'failed', { errors: [{ code: 'failed' }], data: order });
    return order;
  }
}

const isTestDb = /_tmp(\?|$)/.test(process.env.DATABASE_URL ?? '');

(isTestDb ? describe : describe.skip)('Cobros (e2e)', () => {
  const mp = new FakeMercadoPago();
  let app: INestApplication;
  let db: PrismaService;
  let url: string;
  let admin: string, moderator: string, merchant: string, customer: string;
  let businessId: string;
  let listings: string[];
  let settings: any;

  const call = async (method: string, path: string, token?: string | null, body?: object, headers: Record<string, string> = {}) => {
    const response = await fetch(`${url}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'Accept-Language': 'es', 'X-City': 'venancio-aires', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body && JSON.stringify(body),
    });
    return { status: response.status, data: (await response.json().catch(() => null)) as any };
  };
  const signIn = async (email: string, password: string) => (await call('POST', '/auth/login', null, { email, password })).data.accessToken as string;
  const notice = async (type: string, id: string, signature?: string) => {
    const ts = String(Date.now());
    const requestId = randomUUID();
    const v1 = signature ?? createHmac('sha256', mockSigningKey).update(`id:${id.toLowerCase()};request-id:${requestId};ts:${ts};`).digest('hex');
    const { status } = await call('POST', `/payments/webhook?data.id=${id}&type=${type}`, null, { type, action: 'x', data: { id }, live_mode: false }, { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': requestId });
    await new Promise((resolve) => setTimeout(resolve, 500));
    return status;
  };
  const payment = async (id: string, token: string) => (await call('GET', `/payments/${id}`, token)).data;
  const CARD = { method: 'CARD', token: 'tok_0123456789', paymentMethodId: 'master', paymentTypeId: 'credit_card', document: '12345678909' };
  const pay = (id: string, token: string, body: object = { method: 'PIX' }) => call('POST', `/payments/${id}/pay`, token, body);
  const configure = (features: object) => {
    const { plansActivatedAt: _, payments: __, ...rest } = settings;
    return call('PUT', '/monetization/admin', admin, { ...rest, features, company: { legalName: 'Empresa QA', cnpj: '11.222.333/0001-81', address: 'Rua QA 1', email: 'qa@example.test' } });
  };
  const day = (n: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() + n * DAY));
  const plan = async () => (await call('GET', `/monetization/plans/${businessId}`, merchant)).data;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(MercadoPagoClient).useValue(mp).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, transformOptions: { enableImplicitConversion: true } }));
    await app.listen(0);
    url = `http://localhost:${app.getHttpServer().address().port}`;
    db = app.get(PrismaService);
    admin = await signIn('admin@venancioconecta.com', 'admin123456');
    moderator = await signIn('moderador@venancioconecta.com', 'moderator123456');
    merchant = await signIn('comercio@venancioconecta.com', 'comercio123456');
    customer = await signIn('usuario@venancioconecta.com', 'user123456');
    businessId = (await call('GET', '/businesses/mine', merchant)).data[0].id;
    const categoryId = (await call('GET', '/categories')).data[0].id;
    listings = [];
    for (const n of [1, 2, 3]) {
      const { data } = await call('POST', '/listings', customer, { title: `QA bici ${n}`, description: 'Bicicleta de prueba en buen estado', categoryId, type: 'PRODUCT', price: 100 });
      listings.push(data.id);
    }
    settings = (await call('GET', '/monetization/admin', admin)).data;
  });
  afterAll(() => app?.close());

  it('apagado o gratis no se cobra', async () => {
    const attempt = () => call('POST', '/payments/highlight', customer, { listingId: listings[0], days: 7 });
    expect((await attempt()).status).toBe(403);
    expect((await configure({ plans: 'off', highlights: 'free', banners: 'free' })).status).toBe(200);
    expect((await attempt()).status).toBe(403);
    expect((await configure({ plans: 'on', highlights: 'on', banners: 'on' })).status).toBe(200);
  });

  it('valida quién paga y qué', async () => {
    const attempt = async (token: string | null, body: object) => (await call('POST', '/payments/highlight', token, body)).status;
    expect(await attempt(null, { listingId: listings[0], days: 7 })).toBe(401);
    expect(await attempt(merchant, { listingId: listings[0], days: 7 })).toBe(403);
    expect(await attempt(customer, { listingId: listings[0], days: 8 })).toBe(400);
    expect(await attempt(customer, { listingId: listings[0], days: 7, amount: 1 })).toBe(400);
    expect(await attempt(customer, { days: 7 })).toBe(400);
  });

  it('un destacado pagado con Pix sale solo, una sola vez, y el cobro repetido se devuelve', async () => {
    const order = { listingId: listings[0], days: 7 };
    const { id } = (await call('POST', '/payments/highlight', customer, order)).data;
    expect((await call('POST', '/payments/highlight', customer, order)).data.id).toBe(id);
    expect(mp.last(id)).toBeUndefined();
    expect(await payment(id, customer)).toMatchObject({ status: 'PENDING', payable: true, pix: null, processing: false });
    expect((await call('GET', `/payments/${id}`, merchant)).status).toBe(404);
    expect((await pay(id, merchant)).status).toBe(404);

    const { data: opened } = await pay(id, customer);
    const pix = mp.last(id);
    expect(opened).toMatchObject({ status: 'PENDING', pix: { code: `pix-${pix.id}`, image: 'aW1n' } });
    expect(pix).toMatchObject({ key: `${id}-1`, total_amount: '15.00', external_reference: id, processing_mode: 'automatic', payer: { email: 'usuario@venancioconecta.com' } });
    expect(pix.payer.identification).toBeUndefined();
    expect(pix.transactions.payments[0]).toMatchObject({ amount: '15.00', expiration_time: 'PT30M' });
    expect((await pay(id, customer)).data.pix.code).toBe(opened.pix.code);
    expect(Object.keys(mp.orders)).toHaveLength(1);

    mp.paid(id);
    expect(await notice('order', pix.id, '00')).toBe(401);
    expect(await db.highlight.count({ where: { listingId: listings[0] } })).toBe(0);
    expect(await Promise.all([1, 2, 3, 4].map(() => notice('order', pix.id)))).toEqual([200, 200, 200, 200]);
    expect(await payment(id, customer)).toMatchObject({ status: 'COMPLETED', method: 'PIX', pix: null, payable: false });
    expect(await db.highlight.count({ where: { listingId: listings[0] } })).toBe(1);
    expect((await call('GET', '/listings')).data.data[0]).toMatchObject({ id: listings[0], isFeatured: true });

    const again = mp.duplicate(id);
    for (let i = 0; i < 2; i++) await notice('order', again.id);
    expect(mp.refunds).toEqual([again.id]);
    expect((await payment(id, customer)).status).toBe('COMPLETED');
    expect(await db.highlight.count({ where: { listingId: listings[0] } })).toBe(1);
  });

  it('devuelve lo que no puede entregar', async () => {
    const short = (await call('POST', '/payments/highlight', customer, { listingId: listings[1], days: 15 })).data.id;
    await pay(short, customer);
    mp.paid(short, 1);
    expect((await payment(short, customer)).status).toBe('REFUNDED');

    const gone = (await call('POST', '/payments/highlight', customer, { listingId: listings[2], days: 7 })).data.id;
    await pay(gone, customer);
    await call('DELETE', `/listings/${listings[2]}`, customer);
    mp.paid(gone);
    expect((await payment(gone, customer)).status).toBe('REFUNDED');
    expect(await db.highlight.count({ where: { listingId: { in: [listings[1], listings[2]] } } })).toBe(0);
  });

  it('con tarjeta: rechazo, revisión, cambio desde Pix y devolución de la administración', async () => {
    const { id } = (await call('POST', '/payments/highlight', customer, { listingId: listings[1], days: 30 })).data;
    expect((await pay(id, customer, { method: 'CARD' })).status).toBe(400);
    expect((await pay(id, customer, { ...CARD, installments: 12 })).status).toBe(400);

    // Con un Pix abierto se paga con tarjeta: el Pix se anula.
    await pay(id, customer);
    const pix = mp.last(id);
    mp.card = 'failed';
    expect((await pay(id, customer, CARD)).data).toMatchObject({ status: 'PENDING', rejected: true, payable: true, pix: null });
    expect(pix.status).toBe('canceled');

    mp.card = 'processing';
    expect((await pay(id, customer, CARD)).data).toMatchObject({ status: 'PENDING', processing: true, payable: false });
    expect((await pay(id, customer, CARD)).status).toBe(409);
    mp.last(id).status = 'failed';

    mp.card = 'processed';
    const both = await Promise.all([pay(id, customer, CARD), pay(id, customer, CARD)]);
    expect(both.map((r) => r.status)).toContain(201);
    expect(await payment(id, customer)).toMatchObject({ status: 'COMPLETED', method: 'CREDIT_CARD' });
    expect(Object.values(mp.orders).filter((o) => o.external_reference === id && o.status === 'processed')).toHaveLength(1);
    expect(mp.last(id)).toMatchObject({ payer: { identification: { type: 'CPF', number: '12345678909' } } });
    expect(mp.last(id).transactions.payments[0].payment_method).toEqual({ id: 'master', type: 'credit_card', token: CARD.token, installments: 1 });
    expect(JSON.stringify(await db.payment.findUnique({ where: { id } }))).not.toMatch(/12345678909|tok_/);

    expect((await call('GET', '/payments/admin', moderator)).status).toBe(403);
    expect((await call('GET', '/payments/admin?status=COMPLETED&page=1', admin)).data.total).toBe(2);
    mp.down = true;
    expect((await call('POST', `/payments/admin/${id}/refund`, admin)).status).toBe(502);
    mp.down = false;
    expect((await call('POST', `/payments/admin/${id}/refund`, admin)).status).toBe(201);
    expect((await call('POST', `/payments/admin/${id}/refund`, admin)).status).toBe(400);
    expect(await db.highlight.count({ where: { listingId: listings[1] } })).toBe(0);
  });

  it('si el Pix se paga justo al cambiar a tarjeta, la tarjeta no se cobra', async () => {
    const { id } = (await call('POST', '/payments/highlight', customer, { listingId: listings[1], days: 7 })).data;
    await pay(id, customer);
    // Se paga entre la consulta y la anulación.
    const cancel = jest.spyOn(mp, 'cancelOrder').mockImplementationOnce(async () => {
      mp.paid(id);
      throw new MercadoPagoError(409, 'cannot_cancel_order');
    });
    expect((await pay(id, customer, CARD)).data).toMatchObject({ status: 'COMPLETED', method: 'PIX' });
    cancel.mockRestore();
    expect(Object.values(mp.orders).filter((o) => o.external_reference === id)).toHaveLength(1);
    await call('POST', `/payments/admin/${id}/refund`, admin);
  });

  it('la revisión periódica recoge avisos perdidos, reintenta devoluciones y vence lo no pagado', async () => {
    const watch = app.get(PaymentsWatchService);
    const open = async (days: number) => {
      const { id } = (await call('POST', '/payments/highlight', customer, { listingId: listings[1], days })).data;
      expect((await pay(id, customer)).status).toBe(201);
      return id as string;
    };
    const status = async (id: string) => (await db.payment.findUniqueOrThrow({ where: { id } })).status;

    const missed = await open(7);
    mp.paid(missed);
    const unpaid = await open(15);
    await watch.review();
    expect([await status(missed), await status(unpaid)]).toEqual(['COMPLETED', 'PENDING']);
    mp.last(unpaid).status = 'canceled';
    await watch.review(new Date(Date.now() + 2 * DAY));
    expect(await status(unpaid)).toBe('FAILED');
    expect((await pay(unpaid, customer)).status).toBe(409);

    // Se cobró tarde y ya no se puede entregar; la devolución falla la primera vez.
    const refund = jest.spyOn(mp, 'refund').mockRejectedValueOnce(new MercadoPagoError(500, 'caído'));
    await notice('order', mp.paid(unpaid, 1).id);
    expect(await db.payment.findUnique({ where: { id: unpaid } })).toMatchObject({ status: 'COMPLETED', problem: 'undeliverable' });
    refund.mockRestore();
    await watch.review();
    expect(await db.payment.findUnique({ where: { id: unpaid } })).toMatchObject({ status: 'REFUNDED', problem: null });

    // Sin Mercado Pago no se cobra ni se pierde el pago.
    const { id } = (await call('POST', '/payments/highlight', customer, { listingId: listings[1], days: 30 })).data;
    mp.down = true;
    expect((await pay(id, customer)).status).toBe(502);
    mp.down = false;
    expect((await pay(id, customer)).data.pix).toBeTruthy();
    // Una disputa abierta no quita nada; si el comprador recupera el dinero, sí.
    const disputed = mp.last(missed);
    Object.assign(disputed, { status: 'charged_back', status_detail: 'in_process' });
    await notice('order', disputed.id);
    expect(await status(missed)).toBe('COMPLETED');
    disputed.status_detail = 'settled';
    await notice('order', disputed.id);
    expect(await status(missed)).toBe('REFUNDED');
  });

  it('un banner pagado espera aprobación; si se rechaza, se devuelve', async () => {
    const order = { businessId, title: 'QA banner', image: '/uploads/banners/qa.webp', link: null, placement: 'HOME', firstDay: day(0), weeks: 2 };
    const attempt = async (token: string, change: object = {}) => call('POST', '/payments/banner', token, { ...order, ...change });
    expect((await attempt(customer)).status).toBe(403);
    expect((await attempt(merchant, { firstDay: day(-1) })).status).toBe(400);
    expect((await attempt(merchant, { image: 'https://malo.example.test/x.png' })).status).toBe(400);
    expect((await attempt(merchant, { link: 'javascript:alert(1)' })).status).toBe(400);

    const review = (id: string, body: object, token = admin) => call('POST', `/payments/admin/banners/${id}/review`, token, body);
    const buy = async (change: object, amount: number) => {
      const { id } = (await attempt(merchant, change)).data;
      expect((await pay(id, merchant, CARD)).status).toBe(201);
      expect(mp.last(id).total_amount).toBe(amount.toFixed(2));
      const paid = await payment(id, merchant);
      expect(paid).toMatchObject({ status: 'COMPLETED', method: 'CREDIT_CARD' });
      const row = await db.payment.findUniqueOrThrow({ where: { id } });
      return { paymentId: id, bannerId: (row.details as any).bannerId as string };
    };

    const good = await buy({}, 800);
    const shown = async () => (await call('GET', '/ads/banner?placement=HOME')).data.banner?.id;
    expect(await shown()).toBeUndefined();
    const adminNotices = await db.notification.findMany({ where: { user: { role: 'ADMIN' } } });
    expect(adminNotices.some((n) => (n.data as any)?.bannerId === good.bannerId)).toBe(true);
    expect((await review(good.bannerId, { decision: 'APPROVED' }, merchant)).status).toBe(403);
    expect((await review(good.bannerId, { decision: 'REJECTED' })).status).toBe(400);
    expect((await review(good.bannerId, { decision: 'APPROVED' })).status).toBe(201);
    expect(await shown()).toBe(good.bannerId);
    const banner = await db.banner.findUniqueOrThrow({ where: { id: good.bannerId } });
    expect((+banner.endDate - +banner.startDate) / DAY).toBeGreaterThan(13.9);
    expect((await review(good.bannerId, { decision: 'REJECTED', reason: 'tarde' })).status).toBe(409);

    const bad = await buy({ title: 'QA dos', placement: 'JOBS', firstDay: day(3), weeks: 1 }, 200);
    expect((await review(bad.bannerId, { decision: 'REJECTED', reason: 'La imagen no se lee.' })).status).toBe(201);
    expect((await payment(bad.paymentId, merchant)).status).toBe('REFUNDED');
    const mine = (await call('GET', `/ads/business/${businessId}`, merchant)).data.banners.items;
    expect(mine.find((b: any) => b.id === bad.bannerId)).toMatchObject({ review: 'REJECTED', rejectReason: 'La imagen no se lee' });
  });

  it('un mes de plan se suma al que queda y se puede devolver', async () => {
    await db.business.update({ where: { id: businessId }, data: { plan: 'FREE', planExpiresAt: null } });
    const buy = async () => {
      const { id } = (await call('POST', '/payments/plan', merchant, { businessId, plan: 'BASIC' })).data;
      await pay(id, merchant);
      expect(mp.last(id).total_amount).toBe('49.00');
      mp.paid(id);
      expect((await payment(id, merchant)).status).toBe('COMPLETED');
      return id as string;
    };
    expect((await call('POST', '/payments/plan', merchant, { businessId, plan: 'ENTERPRISE' })).status).toBe(400);
    await buy();
    const first = await plan();
    expect(first.plan).toBe('BASIC');
    expect((Date.parse(first.expiresAt) - Date.now()) / DAY).toBeGreaterThan(27);
    const second = await buy();
    expect((Date.parse((await plan()).expiresAt) - Date.parse(first.expiresAt)) / DAY).toBeGreaterThan(27);
    await call('POST', `/payments/admin/${second}/refund`, admin);
    expect((await plan()).expiresAt).toBe(first.expiresAt);
  });

  it('en la app se paga con una clave que solo vale para ese pago', async () => {
    const link = (id: string, token = merchant) => call('POST', `/payments/${id}/app-link`, token);
    const keyed = (method: string, path: string, key: string, body?: object) => call(method, `/payments/app/${path}`, null, body, { 'X-Payment-Key': key });
    const { id } = (await call('POST', '/payments/plan', merchant, { businessId, plan: 'BASIC' })).data;
    const all = { plans: 'on', highlights: 'on', banners: 'on' };

    // Apagado en la app: ni enlace ni precios, aunque en la web se venda.
    expect((await link(id)).status).toBe(403);
    expect((await plan()).mobile).toBe(false);
    expect((await call('GET', '/monetization/plans', customer)).data).toEqual({ enabled: false });

    settings.mobilePlans = true;
    expect((await configure(all)).data.mobilePlans).toBe(true);
    expect((await plan()).mobile).toBe(true);
    const offer = (await call('GET', '/monetization/plans', customer)).data;
    expect(offer.plans.map((p: any) => p.plan)).toEqual(['FREE', 'BASIC', 'PREMIUM']);
    expect((await call('GET', '/monetization/plans')).status).toBe(401);

    expect((await link(id, customer)).status).toBe(404);
    const other = (await call('POST', '/payments/highlight', customer, { listingId: listings[1], days: 7 })).data.id;
    expect((await link(other, customer)).status).toBe(403);

    const { url } = (await link(id)).data as { url: string };
    const [page, key] = url.split('#');
    expect(page).toMatch(new RegExp(`/pay/${id}\\?lang=es$`));
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect((await keyed('GET', id, key)).data).toMatchObject({ id, status: 'PENDING', payable: true, payerEmail: 'comercio@venancioconecta.com' });
    for (const wrong of ['', 'x', key.replace(/.$/, (c) => (c === '0' ? '1' : '0'))]) expect((await keyed('GET', id, wrong)).status).toBe(401);
    expect((await keyed('GET', other, key)).status).toBe(401);
    expect((await call('GET', '/auth/me', key)).status).toBe(401);
    expect((await call('GET', `/payments/${id}`, null, undefined, { 'X-Payment-Key': key })).status).toBe(401);

    const before = Date.parse((await plan()).expiresAt);
    expect((await keyed('POST', `${id}/pay`, key, { method: 'PIX' })).data.pix.code).toBeTruthy();
    mp.paid(id);
    expect((await keyed('GET', id, key)).data.status).toBe('COMPLETED');
    expect((Date.parse((await plan()).expiresAt) - before) / DAY).toBeGreaterThan(27);
    // La sesión del teléfono sigue abierta.
    expect((await call('GET', '/auth/me', merchant)).status).toBe(200);
    settings.mobilePlans = false;
    await configure(all);
  });

  it('los destacados y banners se pagan en la app con su propio interruptor', async () => {
    const link = (id: string, token: string) => call('POST', `/payments/${id}/app-link`, token);
    const all = { plans: 'on', highlights: 'on', banners: 'on' };
    const highlight = (await call('POST', '/payments/highlight', customer, { listingId: listings[1], days: 7 })).data.id;
    const firstDay = new Date(Date.now() + 5 * DAY).toISOString().slice(0, 10);
    const banner = (await call('POST', '/payments/banner', merchant, {
      businessId, title: 'Desde la app', image: '/uploads/banners/app.webp', placement: 'JOBS', firstDay, weeks: 1,
    })).data.id;
    const plan = (await call('POST', '/payments/plan', merchant, { businessId, plan: 'PREMIUM' })).data.id;
    const mobile = async () => [
      (await call('GET', '/ads/highlights/options', customer)).data.mobile,
      (await call('GET', `/ads/business/${businessId}`, merchant)).data.mobile,
    ];

    // Vender los planes en la app no abre la publicidad, ni al revés.
    settings.mobilePlans = true;
    await configure(all);
    expect(await mobile()).toEqual([false, false]);
    expect((await link(highlight, customer)).status).toBe(403);
    expect((await link(banner, merchant)).status).toBe(403);
    settings.mobilePlans = false;
    settings.mobileAds = true;
    expect((await configure(all)).data.mobileAds).toBe(true);
    expect(await mobile()).toEqual([true, true]);
    expect((await link(plan, merchant)).status).toBe(403);
    expect((await link(highlight, merchant)).status).toBe(404);

    for (const [id, token] of [[highlight, customer], [banner, merchant]]) {
      const key = (await link(id, token)).data.url.split('#')[1];
      const keyed = (method: string, path: string, body?: object) => call(method, `/payments/app/${path}`, null, body, { 'X-Payment-Key': key });
      expect((await keyed('POST', `${id}/pay`, { method: 'PIX' })).data.pix.code).toBeTruthy();
      mp.paid(id);
      expect((await keyed('GET', id)).data.status).toBe('COMPLETED');
    }
    const mine = (await call('GET', '/listings/mine', customer)).data;
    expect((mine.data ?? mine).find((l: any) => l.id === listings[1]).isFeatured).toBe(true);
    const { banners } = (await call('GET', `/ads/business/${businessId}`, merchant)).data;
    expect(banners.items.find((b: any) => b.title === 'Desde la app')).toMatchObject({ review: 'PENDING', placement: 'JOBS' });
    settings.mobileAds = false;
    await configure(all);
  });

  it('la renovación automática cobra cada mes y se detiene al cancelar o borrar la cuenta', async () => {
    const subscribe = () => call('POST', '/payments/subscription', merchant, { businessId, plan: 'PREMIUM', payerEmail: 'comprador@example.test' });
    expect((await subscribe()).status).toBe(201);
    expect((await subscribe()).status).toBe(201);
    const [old, live] = Object.values(mp.subscriptions);
    expect([old.status, live.status]).toEqual(['cancelled', 'pending']);
    expect(await plan()).toMatchObject({ plan: 'BASIC', subscription: { status: 'PENDING' } });

    Object.assign(live, { status: 'authorized', next_payment_date: new Date(Date.now() + 30 * DAY).toISOString() });
    await notice('subscription_preapproval', live.id);
    const charge = mp.collect(live.id, 129);
    await Promise.all([notice('payment', charge.payment.id), notice('subscription_authorized_payment', charge.id), notice('subscription_authorized_payment', charge.id)]);
    const active = await plan();
    expect(active).toMatchObject({ plan: 'PREMIUM', subscription: { status: 'ACTIVE' } });
    const left = (Date.parse(active.expiresAt) - Date.now()) / DAY;
    expect(left).toBeGreaterThan(30);
    expect(left).toBeLessThan(35);
    expect((await subscribe()).status).toBe(409);
    expect((await call('POST', '/payments/plan', merchant, { businessId, plan: 'PREMIUM' })).status).toBe(409);

    await notice('subscription_authorized_payment', mp.collect(live.id, 129).id);
    const renewed = (Date.parse((await plan()).expiresAt) - Date.parse(active.expiresAt)) / DAY;
    expect(renewed).toBeGreaterThan(27);
    expect(renewed).toBeLessThan(32);
    expect((await call('GET', `/payments/business/${businessId}`, customer)).status).toBe(403);
    expect((await call('GET', '/payments/admin/subscriptions', admin)).data).toHaveLength(1);
    expect((await configure({ plans: 'off', highlights: 'on', banners: 'on' })).status).toBe(400);

    mp.down = true;
    expect((await call('POST', `/payments/subscription/${businessId}/cancel`, merchant)).status).toBe(502);
    expect((await call('DELETE', '/users/account', merchant)).status).toBe(502);
    mp.down = false;
    expect((await call('POST', `/payments/subscription/${businessId}/cancel`, customer)).status).toBe(403);
    expect((await plan()).subscription.status).toBe('ACTIVE');
    expect((await call('DELETE', '/users/account', merchant)).status).toBe(200);
    expect(live.status).toBe('cancelled');
    expect((await configure({ plans: 'off', highlights: 'on', banners: 'on' })).status).toBe(200);
  });
});
