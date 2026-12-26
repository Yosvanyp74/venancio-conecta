import type { Metadata } from 'next';
import { defaultLanguage, resources } from '@i18n/index';
import { brand } from '../../../../packages/brand/tokens';
import { API_URL, CITY_SLUG } from './utils/constants';

// Solo para el servidor: títulos, descripciones y fotos que ven Google y WhatsApp. Las pantallas usan react-i18next.

/** Dirección pública de la web. En producción es obligatoria: sin ella los enlaces apuntan a este equipo. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:4201').replace(/\/+$/, '');
const TITLE_TEMPLATE = `%s | ${brand.name}`;
const DEFAULT_IMAGE = '/og.png';

type Tree = { [key: string]: string | Tree };

/** Texto en el idioma por defecto: los buscadores no eligen idioma. */
export function t(key: string, values: Record<string, string> = {}): string {
  const text = key.split('.').reduce<string | Tree | undefined>(
    (node, part) => (typeof node === 'object' ? node[part] : undefined),
    resources[defaultLanguage] as unknown as Tree,
  );
  const all: Record<string, string> = { city: brand.defaultCity, name: brand.name, ...values };
  return typeof text === 'string' ? text.replace(/\{\{(\w+)\}\}/g, (_, name) => all[name] ?? '') : key;
}

interface PageInfo {
  title: string;
  description?: string;
  image?: string | null;
  path?: string;
  index?: boolean;
}

export function pageMetadata({ title, description, image, path, index = true }: PageInfo): Metadata {
  const text = description || t('web.seo.siteDescription');
  const images = [image || DEFAULT_IMAGE];
  return {
    // Con `template` para que lo hereden las páginas de dentro.
    title: { default: title, template: TITLE_TEMPLATE },
    description: text,
    // `null` y no nada: si no, heredaría la dirección de la sección.
    alternates: { canonical: path ?? null },
    ...(!index && { robots: { index: false, follow: true } }),
    openGraph: { type: 'website', locale: 'pt_BR', siteName: brand.name, title, description: text, images, ...(path && { url: path }) },
    twitter: { card: 'summary_large_image', title, description: text, images },
  };
}

interface PagePreview {
  title: string;
  description: string;
  path: string;
  index: boolean;
  imagePath: string | null;
  imageUrl: string | null;
}

async function seoApi<T>(path: string, revalidate: number): Promise<T | null> {
  const res = await fetch(`${API_URL}/seo/${path}`, {
    headers: { 'X-City': CITY_SLUG },
    next: { revalidate },
    signal: AbortSignal.timeout(4000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET /seo/${path}: ${res.status}`);
  return res.json();
}

/** Título, texto y foto de un negocio, anuncio, evento, empleo, categoría o persona. */
export async function itemMetadata(type: 'business' | 'listing' | 'event' | 'job' | 'category' | 'user', id: string): Promise<Metadata> {
  try {
    // `id` llega codificado de la dirección.
    const page = await seoApi<PagePreview>(`page/${type}/${encodeURIComponent(decodeURIComponent(id))}`, 300);
    if (!page) return pageMetadata({ title: t('web.seo.missingTitle'), index: false });
    const image = page.imagePath ? `${API_URL}${page.imagePath}` : page.imageUrl;
    if (type === 'category') {
      const name = page.title;
      return pageMetadata({ ...page, title: t('web.seo.categoryTitle', { name }), description: t('web.seo.categoryDescription', { name }), image });
    }
    return pageMetadata({ ...page, image });
  } catch (error) {
    // La página se abre igual, con el título general.
    console.error('No se pudo leer el título de la página', error);
    return {};
  }
}

export async function sitemapEntries(): Promise<{ path: string; updatedAt: string }[]> {
  return (await seoApi<{ path: string; updatedAt: string }[]>('sitemap', 3600)) ?? [];
}
