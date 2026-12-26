import { LegalPage } from '@/components/common/LegalPage';
import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('legal.docs.privacy.title'), path: '/privacy' });

export default function Page() {
  return <LegalPage doc="privacy" />;
}
