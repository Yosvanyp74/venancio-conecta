import { pageMetadata, t } from '@/lib/seo';
export const metadata = pageMetadata({ title: t('web.visual.offers.title'), description: t('web.visual.offers.subtitle'), path: '/offers' });
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
