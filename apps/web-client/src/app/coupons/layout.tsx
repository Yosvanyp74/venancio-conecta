import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.seo.couponsTitle'), description: t('web.seo.couponsDescription'), path: '/coupons' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
