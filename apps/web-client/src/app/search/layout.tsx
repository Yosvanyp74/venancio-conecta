import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.seo.searchTitle'), index: false });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
