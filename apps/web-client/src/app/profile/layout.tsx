import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('navigation.profile'), index: false });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
