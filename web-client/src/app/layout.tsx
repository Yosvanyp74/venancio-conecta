import type { Metadata } from 'next';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { I18nProvider } from '@/components/providers/I18nProvider';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Venancio Conecta - Tu Super App Local',
    template: '%s | Venancio Conecta',
  },
  description:
    'Descubre negocios, productos, empleos, eventos y más en tu comunidad local. Venancio Conecta es tu plataforma todo en uno.',
  keywords: [
    'venancio conecta',
    'marketplace local',
    'negocios',
    'empleos',
    'eventos',
    'cupones',
    'comunidad',
  ],
  openGraph: {
    type: 'website',
    locale: 'es_DO',
    siteName: 'Venancio Conecta',
    title: 'Venancio Conecta - Tu Super App Local',
    description:
      'Descubre negocios, productos, empleos, eventos y más en tu comunidad local.',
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
                <Header />
                <main className="flex-1">{children}</main>
                <Footer />
              </div>
            </I18nProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
