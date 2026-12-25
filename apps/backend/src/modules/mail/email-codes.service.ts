import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { createHash, randomInt } from 'crypto';
import { RedisService } from '../../redis/redis.service';

export type EmailCodeKind = 'reset' | 'verify';

export const CODE_MINUTES: Record<EmailCodeKind, number> = { reset: 15, verify: 60 };
const MAX_TRIES = 5;
const WAIT_SECONDS = 60;
const MAX_PER_HOUR = 5;

const hash = (userId: string, code: string) => createHash('sha256').update(`${userId}:${code}`).digest('hex');

/**
 * Códigos de 6 números que se mandan por correo. En Redis solo queda su huella; pedir otro anula el anterior,
 * sirven una vez y a los 5 fallos dejan de valer.
 */
@Injectable()
export class EmailCodesService {
  constructor(private readonly redis: RedisService) {}

  private key(kind: EmailCodeKind, userId: string, part = 'code') {
    return `email_code:${kind}:${userId}:${part}`;
  }

  /** Crea un código. Lanza 429 si se pidió otro hace menos de un minuto o van demasiados en una hora. */
  async issue(kind: EmailCodeKind, userId: string): Promise<string> {
    const client = this.redis.getClient();
    const tooSoon = () => new HttpException('Espera un poco antes de pedir otro código', HttpStatus.TOO_MANY_REQUESTS);

    if (!(await client.set(this.key(kind, userId, 'wait'), '1', 'EX', WAIT_SECONDS, 'NX'))) throw tooSoon();
    const hourKey = this.key(kind, userId, 'hour');
    // La cuenta se crea con su caducidad para que nunca quede fija.
    await client.set(hourKey, '0', 'EX', 3600, 'NX');
    if ((await client.incr(hourKey)) > MAX_PER_HOUR) throw tooSoon();

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const ttl = CODE_MINUTES[kind] * 60;
    await client.set(this.key(kind, userId, 'tries'), '0', 'EX', ttl);
    await client.set(this.key(kind, userId), hash(userId, code), 'EX', ttl);
    return code;
  }

  /** El correo no salió: se puede volver a pedir sin esperar. */
  async release(kind: EmailCodeKind, userId: string) {
    await this.redis.del(this.key(kind, userId, 'wait'));
  }

  /** Comprueba y gasta el código. */
  async consume(kind: EmailCodeKind, userId: string, code: string): Promise<boolean> {
    const client = this.redis.getClient();
    const key = this.key(kind, userId);
    const saved = await client.get(key);
    if (!saved) return false;
    // Se cuenta antes de comparar: así no se cuelan intentos simultáneos.
    if ((await client.incr(this.key(kind, userId, 'tries'))) > MAX_TRIES) {
      await client.del(key);
      return false;
    }
    if (saved !== hash(userId, code)) return false;
    // Solo uno consigue borrarlo.
    return (await client.del(key)) === 1;
  }
}
