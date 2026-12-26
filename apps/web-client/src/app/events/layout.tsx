import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.seo.eventsTitle'), description: t('web.seo.eventsDescription'), path: '/events' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
