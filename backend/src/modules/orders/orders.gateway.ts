import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { PrismaService } from '../../prisma/prisma.service';
import { getOwnedBusiness } from '../../common/utils/business-access';
import { JwtPayload } from '../../common/interfaces';

export type OrderEvent = 'order:new' | 'order:updated';
export interface OrderEventPayload {
  orderId: string;
  number: number;
  status: string;
}

export const userRoom = (userId: string) => `user:${userId}`;
export const businessRoom = (businessId: string) => `business:${businessId}`;

/**
 * Pedidos en tiempo real. El cliente se conecta a /orders con { auth: { token } } (el mismo JWT de acceso):
 *  - entra solo a su sala de usuario (`order:updated` cuando cambia un pedido suyo);
 *  - el comerciante envía `business:subscribe` con el id de su negocio para recibir `order:new` y `order:updated`.
 * Los eventos solo avisan que algo cambió; los clientes vuelven a pedir los datos a la API.
 */
@WebSocketGateway({ namespace: 'orders' })
export class OrdersGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(OrdersGateway.name);

  @WebSocketServer() server!: Namespace;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * La autenticación va en un middleware: la conexión no se completa hasta verificar el token, así
   * el cliente nunca puede emitir mensajes antes de que `client.data.user` esté listo. Si falla,
   * el cliente recibe `connect_error` con el mensaje "unauthorized" y puede renovar el token.
   */
  afterInit(server: Namespace) {
    server.use(async (client, next) => {
      try {
        await this.authenticate(client);
        next();
      } catch {
        next(new Error('unauthorized'));
      }
    });
  }

  async authenticate(client: Socket) {
    const token = client.handshake.auth?.token;
    if (typeof token !== 'string' || !token) throw new Error('missing token');

    const payload = await this.jwt.verifyAsync<JwtPayload>(token, {
      secret: this.config.get<string>('jwt.secret') || 'fallback-secret',
    });
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, deletedAt: true },
    });
    if (!user || user.deletedAt) throw new Error('user not found');

    client.data.user = { id: user.id, role: user.role };
  }

  async handleConnection(client: Socket) {
    const user = client.data.user as { id: string } | undefined;
    if (user) await client.join(userRoom(user.id));
  }

  @SubscribeMessage('business:subscribe')
  async subscribeBusiness(@ConnectedSocket() client: Socket, @MessageBody() businessId: string) {
    const user = client.data.user as { id: string; role: string } | undefined;
    if (!user || typeof businessId !== 'string') return { ok: false };
    try {
      await getOwnedBusiness(this.prisma, businessId, user);
    } catch {
      return { ok: false };
    }
    await client.join(businessRoom(businessId));
    return { ok: true };
  }

  @SubscribeMessage('business:unsubscribe')
  async unsubscribeBusiness(@ConnectedSocket() client: Socket, @MessageBody() businessId: string) {
    if (typeof businessId === 'string') await client.leave(businessRoom(businessId));
    return { ok: true };
  }

  emitToBusiness(businessId: string, event: OrderEvent, payload: OrderEventPayload) {
    this.safeEmit(businessRoom(businessId), event, payload);
  }

  emitToUser(userId: string, event: OrderEvent, payload: OrderEventPayload) {
    this.safeEmit(userRoom(userId), event, payload);
  }

  private safeEmit(room: string, event: OrderEvent, payload: OrderEventPayload) {
    try {
      this.server?.to(room).emit(event, payload);
    } catch (error) {
      // Un fallo del canal en vivo nunca debe afectar al pedido.
      this.logger.warn(`No se pudo emitir ${event} a ${room}: ${(error as Error).message}`);
    }
  }
}
