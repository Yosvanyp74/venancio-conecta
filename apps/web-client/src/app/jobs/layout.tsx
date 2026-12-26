import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.seo.jobsTitle'), description: t('web.seo.jobsDescription'), path: '/jobs' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
