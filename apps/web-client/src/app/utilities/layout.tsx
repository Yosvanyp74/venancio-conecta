import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.seo.utilitiesTitle'), description: t('web.seo.utilitiesDescription'), path: '/utilities' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
