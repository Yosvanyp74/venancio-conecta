'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Search, Tag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { productsApi } from '@/lib/api/marketplace';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { Pagination } from '@/components/common/Pagination';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';

export default function OffersPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const query = useQuery({ queryKey: ['offers', page, search], queryFn: () => productsApi.offers(page, search) });
  return <div className="page-container py-6 sm:py-8">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="page-heading">{t('web.visual.offers.title')}</h1><p className="mt-2 max-w-xl text-sm text-gray-600">{t('web.visual.offers.subtitle')}</p></div><Link href="/coupons" className="btn-secondary"><Tag className="h-4 w-4" />{t('common.home.seeCoupons')}</Link></div>
    <form role="search" onSubmit={e => { e.preventDefault(); setSearch(input.trim()); setPage(1); }} className="my-5 flex max-w-lg gap-2"><input type="search" value={input} onChange={e => setInput(e.target.value)} className="input-field" placeholder={t('common.header.searchPlaceholder')} aria-label={t('web.visual.search.label')} /><button className="btn-primary" aria-label={t('common.home.heroSearchButton')}><Search className="h-5 w-5" /></button></form>
    {query.isError ? <ErrorMessage onRetry={() => query.refetch()} /> : query.isPending ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-gray-100" aria-busy="true" />)}</div>
      : query.data.data.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{query.data.data.map(p => <ProductCard key={p.id} product={p} />)}</div> : <EmptyState title={t('web.visual.offers.empty')} />}
    <Pagination currentPage={page} totalPages={query.data?.meta.totalPages ?? 1} onPageChange={setPage} />
  </div>;
}
