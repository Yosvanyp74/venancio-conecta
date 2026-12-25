import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { APP_NAME } from '../../common/constants';

export const PLATFORM_SETTINGS_KEY = 'platform.settings';
const CACHE_KEY = 'admin:platform-settings';
const CACHE_TTL_SECONDS = 300;

export interface PlatformSettings {
  platformName: string;
  platformDescription: string;
  cityName: string;
  cityState: string;
  citySlogan: string;
  contactEmail: string;
  supportPhone: string;
  autoApproveListings: boolean;
  maxImagesPerListing: number;
}

// Valores por defecto = comportamiento previo a que existieran los ajustes.
export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platformName: APP_NAME,
  platformDescription: '',
  cityName: 'Venâncio Aires',
  cityState: 'RS',
  citySlogan: 'Capital Nacional do Chimarrão',
  contactEmail: '',
  supportPhone: '',
  autoApproveListings: true,
  maxImagesPerListing: 10,
};

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async getPlatformSettings(): Promise<PlatformSettings> {
    const cached = await this.redis.get<PlatformSettings>(CACHE_KEY);
    if (cached) return cached;

    const row = await this.prisma.systemConfig.findUnique({ where: { key: PLATFORM_SETTINGS_KEY } });
    const stored = (row?.value ?? {}) as Partial<PlatformSettings>;
    const maxImages = Number(stored.maxImagesPerListing);
    const settings: PlatformSettings = {
      ...DEFAULT_PLATFORM_SETTINGS,
      ...stored,
      autoApproveListings: stored.autoApproveListings ?? DEFAULT_PLATFORM_SETTINGS.autoApproveListings,
      maxImagesPerListing:
        Number.isFinite(maxImages) && maxImages >= 1 ? Math.floor(maxImages) : DEFAULT_PLATFORM_SETTINGS.maxImagesPerListing,
    };

    await this.redis.set(CACHE_KEY, settings, CACHE_TTL_SECONDS);
    return settings;
  }

  async invalidate() {
    await this.redis.del(CACHE_KEY);
  }
}
