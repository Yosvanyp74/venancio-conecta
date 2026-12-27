'use client';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { productsApi } from '@/lib/api/marketplace';
import { StorefrontShelf } from '@/components/marketplace/StorefrontShelf';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import type { BusinessType } from '@/types';

export default function ShoppingPage() {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState<BusinessType | undefined>();
  const [page, setPage] = useState(1);
  const query = useQuery({ placeholderData: keepPreviousData, queryKey: ['storefronts', page, search, type], queryFn: () => productsApi.storefronts({ page, limit: 6, search: search || undefined, type }) });
  return (
    <div className="page-container py-6 sm:py-8">
      <h1 className="page-heading">{t('web.visual.shopping.title')}</h1><p className="mt-2 max-w-2xl text-sm text-gray-600">{t('web.visual.shopping.subtitle')}</p>
      <form role="search" onSubmit={e => { e.preventDefault(); setSearch(input.trim()); setPage(1); }} className="mt-5 flex max-w-xl gap-2">
        <input type="search" value={input} onChange={e => setInput(e.target.value)} className="input-field" placeholder={t('web.visual.shopping.search')} aria-label={t('web.visual.shopping.search')} /><button className="btn-primary" aria-label={t('common.home.heroSearchButton')}><Search className="h-5 w-5" /></button>
      </form>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
        <button className={'filter-chip ' + (!type ? 'border-primary-600 bg-primary-50 text-primary-700' : '')} onClick={() => { setType(undefined); setPage(1); }} aria-pressed={!type}>{t('web.visual.shopping.all')}</button>
        {(['RESTAURANT', 'RETAIL', 'SERVICE'] as const).map(value => <button key={value} aria-pressed={type === value} onClick={() => { setType(value); setPage(1); }} className={'filter-chip ' + (type === value ? 'border-primary-600 bg-primary-50 text-primary-700' : '')}>{t(`mobile.enums.businessType.${value}`)}</button>)}
      </div>
      <div className="mt-4 min-h-[calc(100dvh-8rem)] space-y-5 [overflow-anchor:none]">
        {query.isPending ? Array.from({ length: 3 }, (_, i) => <div key={i} className="h-80 animate-pulse rounded-2xl bg-gray-100" aria-busy="true" />)
          : query.isError ? <ErrorMessage onRetry={() => query.refetch()} />
          : query.data.data.length ? query.data.data.map(x => <StorefrontShelf key={x.business.id} storefront={x} />)
          : <EmptyState title={t('web.visual.shopping.empty')} />}
      </div>
      <Pagination currentPage={page} totalPages={query.data?.meta.totalPages ?? 1} onPageChange={setPage} />
    </div>
  );
}
