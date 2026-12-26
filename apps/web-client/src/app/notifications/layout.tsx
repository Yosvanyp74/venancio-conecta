import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('navigation.notifications'), index: false });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
