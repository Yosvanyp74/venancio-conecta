import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.seo.categoriesTitle'), description: t('web.seo.categoriesDescription'), path: '/categories' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
