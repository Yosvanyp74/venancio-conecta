import type { Metadata } from 'next';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { I18nProvider } from '@/components/providers/I18nProvider';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteChrome } from '@/components/layout/SiteChrome';
import { ToastHost } from '@/components/common/ToastHost';
import { SITE_URL } from '@/lib/seo';
import { brand } from '../../../../packages/brand/tokens';
import './globals.css';
import './portal.css';

const TITLE = `${brand.name} · ${brand.defaultCity} — Sua cidade, conectada`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: `%s | ${brand.name}`,
  },
  description:
    `Descubra negócios, produtos, vagas, eventos e muito mais na sua cidade. A ${brand.name} reúne tudo em um só lugar.`,
  keywords: [
    brand.name.toLowerCase(),
    'marketplace local',
    'negócios',
    'empregos',
    'eventos',
    'cupons',
    'comunidade',
    brand.defaultCity,
  ],
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: brand.name,
    title: TITLE,
    description:
      'Descubra negócios, produtos, vagas, eventos e muito mais na sua cidade.',
    images: ['/og.png'],
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        <QueryProvider>
          <AuthProvider>
            <I18nProvider>
              <div className="site-shell flex min-h-[100dvh] min-w-0 flex-col">
                <SiteChrome><Header /></SiteChrome>
                <main id="main-content" className="min-w-0 flex-1" tabIndex={-1}>{children}</main>
                <SiteChrome><Footer /><MobileNav /></SiteChrome>
                <ToastHost />
              </div>
            </I18nProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
