'use client';
import Link from 'next/link';
import { ArrowUpRight, MapPin, MessageCircle, Phone, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SafeImage } from '@/components/common/SafeImage';
import { OpenBadge } from './OpenBadge';
import type { Business } from '@/types';

export function DirectoryBusinessCard({ business: b }: { business: Business }) {
  const { t } = useTranslation();
  const href = '/businesses/' + (b.slug || b.id);
  const directions = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([b.name, b.address, b.city].filter(Boolean).join(', '));
  return <article className="directory-card">
    <Link href={href} className="directory-photo" aria-label={b.name}>
      <SafeImage src={b.coverImage || b.logo} alt={b.name} className="h-full w-full object-cover" />
      <span className="directory-type">{t(`mobile.enums.businessType.${b.businessType}`)}</span>
    </Link>
    <div className="directory-body">
      <div className="directory-identity">
        <SafeImage src={b.logo || b.coverImage} alt="" className="directory-logo" />
        <div className="min-w-0"><Link href={href}><h2>{b.name}</h2></Link><OpenBadge status={b.openStatus} /></div>
      </div>
      {b.description && <p className="directory-description">{b.description}</p>}
      <p className="directory-address"><MapPin size={15} aria-hidden="true" /><span>{b.address || [b.city,b.state].filter(Boolean).join(', ')}</span></p>
      {b.totalReviews > 0 && <p className="directory-rating"><Star size={14} aria-hidden="true" />{Number(b.averageRating).toFixed(1)} <span>({b.totalReviews})</span></p>}
      <div className="directory-actions">
        <Link href={href} className="directory-primary">{t('web.discovery.viewBusiness')}<ArrowUpRight size={16} /></Link>
        <a href={directions} target="_blank" rel="noopener noreferrer" className="directory-secondary" aria-label={t('web.reference.directions')+' · '+b.name}><MapPin size={16}/>{t('web.reference.directions')}</a>
      </div>
      {(b.whatsapp || b.phone) && <div className="directory-contacts">
        {b.whatsapp && <a href={'https://wa.me/'+b.whatsapp.replace(/\D/g,'')} target="_blank" rel="noopener noreferrer"><MessageCircle size={15}/>WhatsApp</a>}
        {b.phone && <a href={'tel:'+b.phone}><Phone size={15}/>{t('common.businessDetail.call')}</a>}
      </div>}
    </div>
  </article>;
}
