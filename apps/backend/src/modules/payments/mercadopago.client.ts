import { Injectable, Logger } from '@nestjs/common';
import { accessToken } from './mercadopago.config';

const TIMEOUT_MS = 15_000;

export class MercadoPagoError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: unknown,
  ) {
    super(message);
  }
}

export interface MpPayment {
  id: number | string;
  /** pending, in_process, approved, authorized, rejected, cancelled, refunded, charged_back */
  status: string;
  external_reference?: string | null;
  transaction_amount: number;
  currency_id: string;
  payment_type_id?: string;
  date_approved?: string | null;
}

/** Orden de la Orders API, la que usan los cobros únicos. Los importes llegan como texto. */
export interface MpOrder {
  id: string;
  status: string;
  status_detail?: string;
  external_reference?: string | null;
  total_amount: string;
  total_paid_amount?: string;
  currency_id?: string;
  transactions?: { payments?: { status?: string; payment_method?: { type?: string; qr_code?: string; qr_code_base64?: string } }[] };
}

const ORDER_STATUS: Record<string, string> = {
  created: 'pending', processing: 'pending', action_required: 'pending', processed: 'approved',
  failed: 'rejected', canceled: 'cancelled', expired: 'cancelled', refunded: 'refunded',
};

/** Una orden, con la misma forma que un pago: así cobro, entrega y devolución son iguales para las dos API. */
export function orderAsPayment(order: MpOrder): MpPayment {
  // Una disputa solo quita lo entregado cuando el dinero ya volvió al comprador.
  const disputed = order.status_detail === 'settled' ? 'charged_back' : 'in_dispute';
  return {
    id: order.id,
    status: order.status === 'charged_back' ? disputed : (ORDER_STATUS[order.status] ?? 'pending'),
    external_reference: order.external_reference,
    transaction_amount: Number(order.total_paid_amount ?? order.total_amount),
    currency_id: order.currency_id ?? 'BRL',
    payment_type_id: order.transactions?.payments?.[0]?.payment_method?.type,
  };
}

const isOrder = (id: string) => /^ORD/i.test(id);

export interface MpSubscription {
  id: string;
  /** pending, authorized, paused, cancelled */
  status: string;
  init_point?: string;
  external_reference?: string | null;
  next_payment_date?: string | null;
}

/** Cada cobro de una suscripción. Su `status` no dice si se pagó: hay que mirar el pago. */
export interface MpCharge {
  id: number | string;
  preapproval_id: string;
  payment?: { id?: number | string | null } | null;
  payment_id?: number | string | null;
}

export const chargePaymentId = (charge: MpCharge) => {
  const id = charge.payment?.id ?? charge.payment_id;
  return id ? String(id) : null;
};

/** Llamadas a la API de Mercado Pago. Las credenciales de prueba usan la misma dirección que las reales. */
@Injectable()
export class MercadoPagoClient {
  private readonly logger = new Logger(MercadoPagoClient.name);

  /** Crea la orden y la cobra. Si una tarjeta se rechaza, Mercado Pago contesta 402 con la orden dentro. */
  async createOrder(body: object, key: string): Promise<MpOrder> {
    const send = () => this.request<MpOrder>('POST', '/v1/orders', body, key);
    try {
      // Sin respuesta no se sabe si cobró: la misma clave devuelve esa orden en vez de crear otra.
      return await send().catch((error: MercadoPagoError) => {
        if (error.status === 0 || error.status >= 500) return send();
        throw error;
      });
    } catch (error) {
      const failed = error instanceof MercadoPagoError && error.status === 402 ? (error.body as { data?: MpOrder } | null)?.data : null;
      if (failed?.id) return failed;
      throw error;
    }
  }

  order(id: string) {
    return this.request<MpOrder>('GET', `/v1/orders/${encodeURIComponent(id)}`);
  }

  /** El QR deja de servir. Falla si ya se pagó. */
  cancelOrder(id: string) {
    return this.request<MpOrder>('POST', `/v1/orders/${encodeURIComponent(id)}/cancel`, undefined, `cancel-${id}`);
  }

  /** Un cobro ya hecho, sea una orden o la cuota de una suscripción. */
  async payment(id: string): Promise<MpPayment> {
    if (isOrder(id)) return orderAsPayment(await this.order(id));
    return this.request<MpPayment>('GET', `/v1/payments/${encodeURIComponent(id)}`);
  }

  /** Devolución total. Repetirla con la misma clave no devuelve dos veces. */
  refund(id: string) {
    const path = isOrder(id) ? `/v1/orders/${encodeURIComponent(id)}/refund` : `/v1/payments/${encodeURIComponent(id)}/refunds`;
    return this.request<{ id: number | string }>('POST', path, isOrder(id) ? undefined : {}, `refund-${id}`);
  }

  createSubscription(body: object) {
    return this.request<MpSubscription>('POST', '/preapproval', body);
  }

  subscription(id: string) {
    return this.request<MpSubscription>('GET', `/preapproval/${encodeURIComponent(id)}`);
  }

  cancelSubscription(id: string) {
    return this.request<MpSubscription>('PUT', `/preapproval/${encodeURIComponent(id)}`, { status: 'cancelled' });
  }

  charge(id: string) {
    return this.request<MpCharge>('GET', `/authorized_payments/${encodeURIComponent(id)}`);
  }

  async chargesOf(subscriptionId: string) {
    const query = new URLSearchParams({ preapproval_id: subscriptionId });
    return (await this.request<{ results?: MpCharge[] }>('GET', `/authorized_payments/search?${query}`)).results ?? [];
  }

  protected async request<T>(method: string, path: string, body?: object, idempotencyKey?: string): Promise<T> {
    const credential = accessToken();
    if (!credential) throw new MercadoPagoError(0, 'Mercado Pago no está conectado');
    // Otra dirección solo en las pruebas automáticas.
    const base = process.env.MERCADOPAGO_API_URL || 'https://api.mercadopago.com';
    let response: Response;
    try {
      response = await fetch(base + path, {
        method,
        headers: {
          Authorization: `Bearer ${credential}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {}),
        },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new MercadoPagoError(0, `Mercado Pago no respondió: ${(error as Error).message}`);
    }
    const data = (await response.json().catch(() => null)) as (T & { message?: string; errors?: { code?: string; message?: string }[] }) | null;
    if (!response.ok || !data) {
      // Sin el cuerpo enviado: puede llevar el correo de quien paga.
      const reason = data?.message ?? data?.errors?.map((e) => e.code ?? e.message).join(', ');
      this.logger.warn(`${method} ${path.split('?')[0]} → ${response.status} ${reason ?? ''}`);
      throw new MercadoPagoError(response.status, reason || `Error ${response.status}`, data);
    }
    return data;
  }
}
