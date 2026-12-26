'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <Image src="/logo.svg" alt="" width={32} height={32} />
              <span className="text-white font-bold text-lg">{t('common.appName')}</span>
            </div>
            <p className="text-sm text-gray-400">
              {t('common.footer.tagline')}
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-white font-semibold mb-3">{t('common.footer.explore')}</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/listings" className="hover:text-white transition">{t('common.footer.links.listings')}</Link></li>
              <li><Link href="/businesses" className="hover:text-white transition">{t('common.footer.links.businesses')}</Link></li>
              <li><Link href="/events" className="hover:text-white transition">{t('common.footer.links.events')}</Link></li>
              <li><Link href="/jobs" className="hover:text-white transition">{t('common.footer.links.jobs')}</Link></li>
              <li><Link href="/coupons" className="hover:text-white transition">{t('common.footer.links.coupons')}</Link></li>
              <li><Link href="/utilities" className="hover:text-white transition">{t('common.footer.links.utilities')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-3">{t('common.footer.support')}</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/help" className="hover:text-white transition">{t('common.footer.links.help')}</Link></li>
              <li><Link href="/terms" className="hover:text-white transition">{t('common.footer.links.terms')}</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition">{t('common.footer.links.privacy')}</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">{t('common.footer.links.contact')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-3">{t('common.footer.company')}</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-white transition">{t('common.footer.links.about')}</Link></li>
              <li><Link href="/businesses/create" className="hover:text-white transition">{t('common.footer.links.registerBusiness')}</Link></li>
              <li><Link href="/advertise" className="hover:text-white transition">{t('common.footer.links.advertise')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} {t('common.appName')}. {t('common.footer.copyright')}</p>
        </div>
      </div>
    </footer>
  );
}
