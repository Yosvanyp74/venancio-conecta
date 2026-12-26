import { LegalPage } from '@/components/common/LegalPage';
import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('legal.docs.terms.title'), path: '/terms' });

export default function Page() {
  return <LegalPage doc="terms" />;
}
