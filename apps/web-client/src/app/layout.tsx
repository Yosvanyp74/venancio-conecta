import type { Metadata } from 'next';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { I18nProvider } from '@/components/providers/I18nProvider';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SiteChrome } from '@/components/layout/SiteChrome';
import { ToastHost } from '@/components/common/ToastHost';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Venancio Conecta — Sua cidade, conectada',
    template: '%s | Venancio Conecta',
  },
  description:
    'Descubra negócios, produtos, vagas, eventos e muito mais na sua cidade. O Venancio Conecta reúne tudo em um só lugar.',
  keywords: [
    'venancio conecta',
    'marketplace local',
    'negócios',
    'empregos',
    'eventos',
    'cupons',
    'comunidade',
    'Venâncio Aires',
  ],
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Venancio Conecta',
    title: 'Venancio Conecta — Sua cidade, conectada',
    description:
      'Descubra negócios, produtos, vagas, eventos e muito mais na sua cidade.',
  },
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
              <div className="flex min-h-screen flex-col">
                <SiteChrome><Header /></SiteChrome>
                <main className="flex-1">{children}</main>
                <SiteChrome><Footer /></SiteChrome>
                <ToastHost />
              </div>
            </I18nProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
