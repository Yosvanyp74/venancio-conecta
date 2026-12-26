import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('common.mobileSettings.actions.deleteAccount'), path: '/delete-account' });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
