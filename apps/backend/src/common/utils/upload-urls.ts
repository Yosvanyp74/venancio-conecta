/**
 * Archivos subidos: en la base se guarda solo la ruta (`/uploads/...`) y al responder se antepone
 * la dirección por la que llegó cada cliente (localhost en la web, la IP del Mac en el teléfono).
 */
const UPLOADS_PREFIX = '/uploads/';
const ABSOLUTE_UPLOAD_RE = /^https?:\/\/([^/\s]+)(\/uploads\/\S*)$/i;
const LOCAL_HOST_RE =
  /^(localhost|127(\.\d+){3}|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2}|[\w-]+\.local)(:\d+)?$/i;

/** Ruta `/uploads/...` si la cadena apunta a un archivo nuestro; si no, null. */
export function uploadPathOf(value: string, ownHosts: string[] = []): string | null {
  if (value.startsWith(UPLOADS_PREFIX) && !/\s/.test(value)) return value;
  const match = ABSOLUTE_UPLOAD_RE.exec(value);
  if (!match) return null;
  const [, host, path] = match;
  return LOCAL_HOST_RE.test(host) || ownHosts.includes(host.toLowerCase()) ? path : null;
}

/** Recorre arrays y objetos planos sin mutarlos; Date, Decimal, Buffer, streams… pasan intactos. */
function mapStrings(value: unknown, fn: (s: string) => string): unknown {
  if (typeof value === 'string') return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn));
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapStrings(v, fn)]));
  }
  return value;
}

export const toStoredUploads = <T>(value: T, ownHosts: string[] = []): T =>
  mapStrings(value, (s) => uploadPathOf(s, ownHosts) ?? s) as T;

export const toPublicUploads = <T>(value: T, baseUrl: string, ownHosts: string[] = []): T =>
  mapStrings(value, (s) => {
    const path = uploadPathOf(s, ownHosts);
    return path ? `${baseUrl}${path}` : s;
  }) as T;
