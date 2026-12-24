import { createHash } from 'crypto';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

export const PAYMENT_KEY_HEADER = 'x-payment-key';
/** Lo que dura la clave con la que la app abre la página de un pago. */
export const PAYMENT_KEY_SECONDS = 2 * 60 * 60;

/** En Redis no se guarda la clave, solo su huella. */
export const paymentKeyEntry = (key: string) => `payment_key:${createHash('sha256').update(key).digest('hex')}`;

export interface PaymentKey {
  paymentId: string;
  userId: string;
}

/**
 * Deja ver y pagar un solo pago (`:id`) a quien trae su clave, sin sesión.
 * La página se abre dentro de la app: iniciar sesión en ella cerraría la del teléfono, porque hay un solo refresh token por usuario.
 */
@Injectable()
export class PaymentKeyGuard implements CanActivate {
  constructor(
    private readonly redis: RedisService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request & { user?: unknown }>();
    const key = request.headers[PAYMENT_KEY_HEADER];
    const entry = typeof key === 'string' && key ? await this.redis.get<PaymentKey>(paymentKeyEntry(key)) : null;
    if (!entry || entry.paymentId !== request.params.id) throw new UnauthorizedException('Enlace de pago inválido o vencido');
    const user = await this.prisma.user.findFirst({
      where: { id: entry.userId, deletedAt: null, status: { notIn: ['SUSPENDED', 'BANNED'] } }, select: { id: true, email: true },
    });
    if (!user) throw new UnauthorizedException('Enlace de pago inválido o vencido');
    // Sin su rol: la clave no da permisos de administración.
    request.user = { ...user, role: 'USER' };
    return true;
  }
}
