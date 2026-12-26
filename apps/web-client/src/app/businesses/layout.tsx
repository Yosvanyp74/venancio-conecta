import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.seo.businessesTitle'), description: t('web.seo.businessesDescription'), path: '/businesses' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
