import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { SendMessageDto } from './dto';
import { NotificationsService } from '../notifications/notifications.service';
import { notificationLang } from '../orders/order-status';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly notifications: NotificationsService,
  ) {}

  async sendMessage(senderId: string, dto: SendMessageDto) {
    const receiver = await this.prisma.user.findUnique({ where: { id: dto.receiverId } });
    if (!receiver || receiver.deletedAt) throw new NotFoundException('Usuario destinatario no encontrado');

    const message = await this.prisma.message.create({
      data: {
        senderId,
        receiverId: dto.receiverId,
        content: dto.content,
        type: (dto.type as any) || 'TEXT',
        mediaUrl: dto.mediaUrl,
        listingId: dto.listingId,
      },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        receiver: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
    });

    await this.notifyReceiver(message, receiver.language);
    return message;
  }

  /** Aviso (y push) al destinatario. Un fallo aquí nunca debe impedir el envío del mensaje. */
  private async notifyReceiver(
    message: {
      id: string;
      senderId: string;
      receiverId: string;
      type: string;
      content: string;
      sender: { id: string; firstName: string; lastName: string; avatar: string | null };
    },
    receiverLanguage?: string | null,
  ) {
    if (message.senderId === message.receiverId) return;
    try {
      const lang = notificationLang(receiverLanguage);
      const senderName = `${message.sender.firstName} ${message.sender.lastName}`.trim();
      const LABELS: Record<string, { es: string; pt: string }> = {
        IMAGE: { es: 'Te envió una foto', pt: 'Enviou uma foto' },
        AUDIO: { es: 'Te envió un audio', pt: 'Enviou um áudio' },
        DOCUMENT: { es: 'Te envió un documento', pt: 'Enviou um documento' },
        LOCATION: { es: 'Te compartió una ubicación', pt: 'Compartilhou uma localização' },
      };
      const preview = LABELS[message.type]
        ? LABELS[message.type][lang]
        : message.content.length > 140
          ? `${message.content.slice(0, 137)}...`
          : message.content;
      await this.notifications.createOrReplaceUnread(
        {
          userId: message.receiverId,
          type: 'NEW_MESSAGE',
          title: senderName,
          message: preview,
          data: {
            senderName,
            senderAvatar: message.sender.avatar,
            messageId: message.id,
          },
          actionUrl: `/messages/${message.senderId}`,
        },
        message.senderId,
      );
    } catch (error) {
      this.logger.error(`No se pudo notificar el mensaje ${message.id}`, error as Error);
    }
  }

  async getConversations(userId: string, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    // Obtener últimos mensajes agrupados por conversación
    const conversations = await this.prisma.$queryRaw<any[]>`
      SELECT DISTINCT ON (conversation_partner)
        m.*,
        CASE
          WHEN m."senderId" = ${userId} THEN m."receiverId"
          ELSE m."senderId"
        END AS conversation_partner
      FROM messages m
      WHERE (m."senderId" = ${userId} OR m."receiverId" = ${userId})
        AND NOT (${userId} = ANY(COALESCE(m."deletedFor", ARRAY[]::text[])))
      ORDER BY conversation_partner, m."createdAt" DESC
      LIMIT ${take} OFFSET ${skip}
    `;

    // Enriquecer con datos del usuario
    const enriched = await Promise.all(
      conversations.map(async (conv: any) => {
        const partner = await this.prisma.user.findUnique({
          where: { id: conv.conversation_partner },
          select: { id: true, firstName: true, lastName: true, avatar: true },
        });

        const unreadCount = await this.prisma.message.count({
          where: {
            senderId: conv.conversation_partner,
            receiverId: userId,
            isRead: false,
          },
        });

        return {
          partner,
          lastMessage: {
            id: conv.id,
            content: conv.content,
            type: conv.type,
            createdAt: conv.createdAt,
            isRead: conv.isRead,
          },
          unreadCount,
        };
      }),
    );

    const total = await this.prisma.$queryRaw<any[]>`
      SELECT COUNT(DISTINCT CASE
        WHEN m."senderId" = ${userId} THEN m."receiverId"
        ELSE m."senderId"
      END) as count
      FROM messages m
      WHERE (m."senderId" = ${userId} OR m."receiverId" = ${userId})
        AND NOT (${userId} = ANY(COALESCE(m."deletedFor", ARRAY[]::text[])))
    `;

    const totalCount = Number(total[0]?.count || 0);
    const totalPages = Math.ceil(totalCount / take);

    return {
      data: enriched,
      meta: { total: totalCount, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async getConversation(
    userId: string,
    otherUserId: string,
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const where = {
      OR: [
        { senderId: userId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: userId },
      ],
      NOT: { deletedFor: { has: userId } },
    };

    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        },
      }),
      this.prisma.message.count({ where }),
    ]);

    // Marcar como leídos los mensajes recibidos
    await this.prisma.message.updateMany({
      where: {
        senderId: otherUserId,
        receiverId: userId,
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    });

    const totalPages = Math.ceil(total / take);
    return {
      data: messages.reverse(),
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async markAsRead(messageId: string, userId: string) {
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message) throw new NotFoundException('Mensaje no encontrado');
    if (message.receiverId !== userId) throw new ForbiddenException('Este mensaje no es para ti');

    return this.prisma.message.update({
      where: { id: messageId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async deleteMessage(messageId: string, userId: string) {
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message) throw new NotFoundException('Mensaje no encontrado');
    if (message.senderId !== userId && message.receiverId !== userId) {
      throw new ForbiddenException('No tienes permisos sobre este mensaje');
    }

    // Soft delete: agregar userId a deletedFor
    await this.prisma.message.update({
      where: { id: messageId },
      data: { deletedFor: { push: userId } },
    });

    return { message: 'Mensaje eliminado' };
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.message.count({
      where: { receiverId: userId, isRead: false },
    });
    return { unreadCount: count };
  }
}
