import { pageMetadata, t } from '@/lib/seo';
export const metadata = pageMetadata({ title: t('web.visual.shopping.title'), description: t('web.visual.shopping.subtitle'), path: '/shopping' });
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
