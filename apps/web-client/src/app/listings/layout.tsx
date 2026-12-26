import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.seo.listingsTitle'), description: t('web.seo.listingsDescription'), path: '/listings' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
