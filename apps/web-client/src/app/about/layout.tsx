import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.pages.aboutTitle'), path: '/about' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
