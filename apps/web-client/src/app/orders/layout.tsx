import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('marketplace.myOrders.title'), index: false });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
