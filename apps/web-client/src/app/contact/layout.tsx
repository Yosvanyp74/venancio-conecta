import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.pages.contactTitle'), path: '/contact' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
