import type { MetadataRoute } from 'next';
import { sitemapEntries, SITE_URL } from '@/lib/seo';

// Al momento y no al compilar: entonces la API puede no estar en marcha.
export const dynamic = 'force-dynamic';

const SECTIONS = ['/', '/businesses', '/shopping', '/offers', '/listings', '/jobs', '/events', '/coupons', '/categories', '/utilities', '/about', '/contact', '/terms', '/privacy'];

/** Mapa del sitio para Google. Si la API falla se responde con error: un mapa a medias haría desaparecer páginas. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await sitemapEntries();
  return [
    ...SECTIONS.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...entries.map(({ path, updatedAt }) => ({ url: `${SITE_URL}${path}`, lastModified: updatedAt })),
  ];
}
