import { createHmac, timingSafeEqual } from 'crypto';

type Env = Record<string, string | undefined>;

/** Solo cuentan credenciales con el formato de Mercado Pago: el valor de ejemplo no lo es. */
export const accessToken = (env: Env = process.env) => {
  const token = env.MERCADOPAGO_ACCESS_TOKEN?.trim() ?? '';
  return /^(APP_USR|TEST)-\S{10,}$/.test(token) ? token : null;
};

/** ¿Se puede cobrar en línea? Si no, los precios se ven igual y se contrata escribiendo a la empresa. */
export const paymentsConnected = (env: Env = process.env) => accessToken(env) !== null;

/** Clave pública: la usa el formulario de tarjeta en el navegador. Sin ella solo se ofrece Pix. */
export const publicKey = (env: Env = process.env) => {
  const key = env.MERCADOPAGO_PUBLIC_KEY?.trim() ?? '';
  return /^(APP_USR|TEST)-\S{10,}$/.test(key) ? key : null;
};

export const webhookSecret = (env: Env = process.env) => env.MERCADOPAGO_WEBHOOK_SECRET?.trim() || null;

/** Firma de los avisos: HMAC-SHA256 de `id:…;request-id:…;ts:…;` con la clave secreta de Webhooks. */
export function validSignature(input: { signature?: string; requestId?: string; dataId?: string }, secret: string | null): boolean {
  const { signature, requestId, dataId } = input;
  if (!secret || !signature || !requestId || !dataId) return false;
  const parts = new Map(signature.split(',').map((p) => p.split('=').map((s) => s.trim()) as [string, string]));
  const ts = parts.get('ts');
  const v1 = parts.get('v1');
  if (!ts || !v1) return false;
  const expected = createHmac('sha256', secret).update(`id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`).digest();
  const received = Buffer.from(v1, 'hex');
  return received.length === expected.length && timingSafeEqual(received, expected);
}
