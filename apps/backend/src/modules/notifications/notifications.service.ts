import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../../common/constants';
import { PaginatedResult } from '../../common/interfaces';
import { CreateNotificationDto } from './dto';
import { PushService } from './push.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
  ) {}

  async create(dto: CreateNotificationDto) {
    const notification = await this.prisma.notification.create({
      data: dto as any,
    });
    // El push va aparte (no espera a Expo ni lanza): la notificación ya está guardada.
    void this.push.sendToUser(dto.userId, {
      title: dto.title,
      body: dto.message,
      data: { ...(dto.data ?? {}), type: dto.type, notificationId: notification.id, actionUrl: dto.actionUrl },
    });
    return notification;
  }

  /**
   * Como `create`, pero agrupa por remitente: si el destinatario ya tiene un aviso sin leer de ese
   * mismo remitente y tipo, lo actualiza en vez de añadir otra fila (una conversación de 20 mensajes
   * no debe llenar la lista). El push sale igualmente con cada mensaje.
   */
  async createOrReplaceUnread(dto: CreateNotificationDto, senderId: string) {
    const existing = await this.prisma.notification.findFirst({
      where: {
        userId: dto.userId,
        type: dto.type as any,
        isRead: false,
        data: { path: ['senderId'], equals: senderId },
      },
      select: { id: true },
    });
    if (!existing) return this.create({ ...dto, data: { ...(dto.data ?? {}), senderId } });

    const notification = await this.prisma.notification.update({
      where: { id: existing.id },
      data: {
        title: dto.title,
        message: dto.message,
        data: { ...(dto.data ?? {}), senderId } as any,
        actionUrl: dto.actionUrl,
        createdAt: new Date(),
      },
    });
    void this.push.sendToUser(dto.userId, {
      title: dto.title,
      body: dto.message,
      data: { ...(dto.data ?? {}), senderId, type: dto.type, notificationId: notification.id, actionUrl: dto.actionUrl },
    });
    return notification;
  }

  async createBulk(userIds: string[], data: Omit<CreateNotificationDto, 'userId'>) {
    const result = await this.prisma.notification.createMany({
      data: userIds.map((userId) => ({ ...data, userId })) as any[],
    });
    for (const userId of userIds) {
      void this.push.sendToUser(userId, {
        title: data.title,
        body: data.message,
        data: { ...(data.data ?? {}), type: data.type, actionUrl: data.actionUrl },
      });
    }
    return result;
  }

  async findAll(
    userId: string,
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
  ): Promise<PaginatedResult<any>> {
    const take = Math.min(limit, MAX_LIMIT);
    const skip = (page - 1) * take;

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    const totalPages = Math.ceil(total / take);
    return {
      data: notifications,
      meta: { total, page, limit: take, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }

  async getUnread(userId: string) {
    const [notifications, count] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId, isRead: false },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);
    return { notifications, unreadCount: count };
  }

  async markAsRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw new NotFoundException('Notificación no encontrada');
    if (notification.userId !== userId) throw new NotFoundException('Notificación no encontrada');

    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { message: 'Todas las notificaciones marcadas como leídas' };
  }

  async remove(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw new NotFoundException('Notificación no encontrada');
    if (notification.userId !== userId) throw new NotFoundException('Notificación no encontrada');

    await this.prisma.notification.delete({ where: { id } });
    return { message: 'Notificación eliminada' };
  }
}
