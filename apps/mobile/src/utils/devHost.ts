export const API_PORT = 4200;

/**
 * Host del Mac a partir de la dirección con la que Expo Go se conectó a Metro ("192.168.1.5:8081").
 * Solo vale para IPs, localhost y nombres .local: por túnel (exp.direct) la API no está en ese host.
 */
export function devHostFrom(hostUri?: string | null): string | null {
  const host = hostUri?.replace(/^\w+:\/\//, '').split(/[/:?]/)[0];
  if (!host) return null;
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host === 'localhost' || host.endsWith('.local') ? host : null;
}
