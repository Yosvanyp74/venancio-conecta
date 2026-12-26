import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      disallow: [
        '/profile', '/messages', '/orders', '/cart', '/notifications', '/pay/', '/payments/',
        '/listings/create', '/businesses/create', '/listings/*/edit',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
