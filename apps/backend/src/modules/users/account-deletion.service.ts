import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { BusinessesService } from '../businesses/businesses.service';
import { ACTIVE_STATUSES } from '../orders/order-status';
import { OrdersService } from '../orders/orders.service';
import { SubscriptionsService } from '../payments/subscriptions.service';

/** Un pedido aceptado que lleva este tiempo sin moverse no impide eliminar la cuenta. */
const STALE_ORDER_MS = 7 * 24 * 60 * 60 * 1000;
const UPLOAD = /^\/uploads\/[a-z]+\/[\w.-]+$/;

/** Columnas donde se guardan rutas de archivos subidos (las de tipo lista, aparte). */
const FILE_COLUMNS: [table: string, column: string][] = [
  ['users', 'avatar'], ['users', 'coverImage'], ['businesses', 'logo'], ['businesses', 'coverImage'],
  ['business_images', 'url'], ['listing_images', 'url'], ['listing_images', 'thumbnail'], ['events', 'coverImage'],
  ['coupons', 'image'], ['categories', 'image'], ['cities', 'logo'], ['banners', 'image'], ['messages', 'mediaUrl'],
  ['job_applications', 'resumeUrl'], ['order_items', 'productImage'],
];
const FILE_LIST_COLUMNS: [table: string, column: string][] = [
  ['products', 'images'], ['events', 'images'], ['reviews', 'images'], ['reports', 'screenshots'],
];

/**
 * Elimina una cuenta: retira lo que publica y borra sus datos personales.
 * La fila del usuario queda sin datos, para no romper lo que también es de otros: pedidos, chats y valoraciones.
 */
@Injectable()
export class AccountDeletionService {
  private readonly logger = new Logger(AccountDeletionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly businesses: BusinessesService,
    private readonly orders: OrdersService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  async deleteAccount(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const businesses = await this.prisma.business.findMany({ where: { userId }, include: { images: true, products: true } });
    const businessIds = businesses.map((b) => b.id);

    // Todo lo que puede impedirlo se comprueba antes de tocar nada.
    await this.businesses.assertNoOpenOrders(businessIds);
    const ongoing = await this.prisma.order.count({
      where: { userId, status: { in: ACTIVE_STATUSES }, updatedAt: { gte: new Date(Date.now() - STALE_ORDER_MS) } },
    });
    if (ongoing > 0) throw new ConflictException('Tienes pedidos en curso: espera a recibirlos para eliminar la cuenta');

    for (const id of businessIds) await this.subscriptions.cancelForBusiness(id);

    const pending = await this.prisma.order.findMany({ where: { userId, status: 'PENDING' }, select: { id: true } });
    for (const { id } of pending) await this.orders.cancelByCustomer(id, { id: userId, role: user.role }, {});
    for (const b of businesses) if (!b.deletedAt) await this.businesses.retire(b.id, userId);

    const files = await this.filesOf(user, businesses);
    await this.erase(user, businessIds);
    await this.redis.del(`user:${userId}:profile`);
    await this.redis.del(`refresh_token:${userId}`);
    await this.removeFiles(files);

    return { message: 'Cuenta eliminada correctamente' };
  }

  private async filesOf(
    user: { id: string; avatar: string | null; coverImage: string | null },
    businesses: { id: string; logo: string | null; coverImage: string | null; images: { url: string }[]; products: { images: string[] }[] }[],
  ) {
    const [banners, payments, listingImages, applications] = await Promise.all([
      this.prisma.banner.findMany({ where: { businessId: { in: businesses.map((b) => b.id) } }, select: { image: true } }),
      // Banners sin pagar: su imagen solo está en el pago.
      this.prisma.payment.findMany({ where: { userId: user.id, type: 'BANNER' }, select: { details: true } }),
      this.prisma.listingImage.findMany({ where: { listing: { userId: user.id } }, select: { url: true, thumbnail: true } }),
      this.prisma.jobApplication.findMany({ where: { userId: user.id }, select: { resumeUrl: true } }),
    ]);
    return [
      user.avatar,
      user.coverImage,
      ...banners.map((b) => b.image),
      ...payments.map((p) => (p.details as { image?: string } | null)?.image ?? null),
      ...listingImages.flatMap((i) => [i.url, i.thumbnail]),
      ...applications.map((a) => a.resumeUrl),
      ...businesses.flatMap((b) => [b.logo, b.coverImage, ...b.images.map((i) => i.url), ...b.products.flatMap((p) => p.images)]),
    ];
  }

  private async erase(user: { id: string; email: string }, businessIds: string[]) {
    const userId = user.id;
    await this.prisma.$transaction(async (tx) => {
      // Contadores de lo que dejó en contenido ajeno.
      const [favorites, follows, applications] = await Promise.all([
        tx.favoriteListing.findMany({ where: { userId }, select: { listingId: true } }),
        tx.businessFollower.findMany({ where: { userId }, select: { businessId: true } }),
        tx.jobApplication.findMany({ where: { userId }, select: { jobId: true } }),
      ]);
      await tx.listing.updateMany({
        where: { id: { in: favorites.map((f) => f.listingId) }, favoritesCount: { gt: 0 } },
        data: { favoritesCount: { decrement: 1 } },
      });
      await tx.business.updateMany({
        where: { id: { in: follows.map((f) => f.businessId) }, totalFollowers: { gt: 0 } },
        data: { totalFollowers: { decrement: 1 } },
      });
      await tx.job.updateMany({
        where: { id: { in: applications.map((a) => a.jobId) }, applicationsCount: { gt: 0 } },
        data: { applicationsCount: { decrement: 1 } },
      });

      await tx.favoriteListing.deleteMany({ where: { userId } });
      await tx.businessFollower.deleteMany({ where: { userId } });
      await tx.jobApplication.deleteMany({ where: { userId } });
      await tx.eventRsvp.deleteMany({ where: { userId } });
      await tx.banner.deleteMany({ where: { businessId: { in: businessIds } } });
      await tx.savedAlert.deleteMany({ where: { userId } });
      await tx.notification.deleteMany({ where: { userId } });
      await tx.deviceToken.deleteMany({ where: { userId } });
      await tx.searchHistory.deleteMany({ where: { userId } });
      await tx.teamInvitation.deleteMany({ where: { email: user.email } });
      await tx.listing.deleteMany({ where: { userId } });
      await tx.job.deleteMany({ where: { userId } });

      await tx.order.updateMany({ where: { userId }, data: { deliveryAddress: null, customerPhone: null, customerNotes: null } });

      // Del negocio queda el nombre, que sale en los pedidos de sus clientes.
      await tx.businessImage.deleteMany({ where: { businessId: { in: businessIds } } });
      await tx.product.updateMany({ where: { businessId: { in: businessIds } }, data: { images: [] } });
      await tx.business.updateMany({
        where: { id: { in: businessIds } },
        data: {
          description: null, logo: null, coverImage: null, phone: '', whatsapp: null, email: null, website: null,
          facebook: null, instagram: null, twitter: null, tiktok: null, address: '', postalCode: null,
          latitude: 0, longitude: 0, verificationDocuments: Prisma.DbNull,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          // El correo queda libre para volver a registrarse.
          email: `deleted-${userId}@deleted.invalid`,
          password: '',
          firstName: 'Conta',
          lastName: 'excluída',
          phone: null, avatar: null, coverImage: null, bio: null, city: null, state: null, address: null,
          latitude: null, longitude: null, neighborhood: null, cityId: null, identityDocuments: Prisma.DbNull,
          emailVerified: false, emailVerifiedAt: null, phoneVerified: false, phoneVerifiedAt: null,
          isIdentityVerified: false, identityVerifiedAt: null, role: 'USER', notificationsEnabled: false,
          emailNotifications: false, pushNotifications: false, lastLoginAt: null, lastActiveAt: null,
          deletedAt: new Date(),
        },
      });
    });
  }

  /** Borra los archivos que ya nadie usa. Un fallo aquí no deshace la eliminación. */
  private async removeFiles(files: (string | null)[]) {
    for (const file of new Set(files)) {
      if (!file || !UPLOAD.test(file)) continue;
      try {
        // La ruta la pudo escribir el usuario: si otra persona usa ese archivo, no se toca.
        if (await this.isInUse(file)) continue;
        await fs.rm(path.join(process.cwd(), file), { force: true });
      } catch (error) {
        this.logger.error(`No se pudo borrar ${file}`, (error as Error).stack);
      }
    }
  }

  private async isInUse(file: string): Promise<boolean> {
    const like = `%${file}%`;
    const checks = [
      ...FILE_COLUMNS.map(([t, c]) => Prisma.sql`SELECT 1 FROM ${Prisma.raw(`"${t}"`)} WHERE ${Prisma.raw(`"${c}"`)} LIKE ${like}`),
      ...FILE_LIST_COLUMNS.map(
        ([t, c]) => Prisma.sql`SELECT 1 FROM ${Prisma.raw(`"${t}"`)} WHERE array_to_string(${Prisma.raw(`"${c}"`)}, ' ') LIKE ${like}`,
      ),
    ];
    const rows = await this.prisma.$queryRaw<unknown[]>`SELECT 1 FROM (${Prisma.join(checks, ' UNION ALL ')}) AS uses LIMIT 1`;
    return rows.length > 0;
  }
}
