import { ComingSoonPage } from '@/components/common/ComingSoonPage';
import { pageMetadata, t } from '@/lib/seo';

export const metadata = pageMetadata({ title: t('web.pages.advertiseTitle'), path: '/advertise' });

export default function Page() {
  return <ComingSoonPage titleKey="web.pages.advertiseTitle" />;
}
