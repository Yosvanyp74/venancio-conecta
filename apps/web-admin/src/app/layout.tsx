import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { I18nProvider } from '@/components/providers/I18nProvider';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { brand } from '../../../../packages/brand/tokens';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: `${brand.name} - Admin`,
  description: `Painel de administração da ${brand.name}`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <QueryProvider>
          <AuthProvider>
            <I18nProvider><AdminLayout>{children}</AdminLayout></I18nProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
