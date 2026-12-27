'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Search, ShoppingBag, Store, SlidersHorizontal } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { productsApi } from '@/lib/api/marketplace';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import type { ProductKind, ProductBrowseQuery } from '@/types';

export default function ShoppingPage() {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [filters, setFilters] = useState<ProductBrowseQuery>({ sort: 'newest' });
  const [page, setPage] = useState(1);
  const update = (patch: Partial<ProductBrowseQuery>) => { setFilters(prev=>({...prev,...patch})); setPage(1); };
  const query = useQuery({ placeholderData: keepPreviousData, queryKey: ['shopping-products', page, filters], queryFn: () => productsApi.browse({ ...filters, page, limit: 12 }) });
  const clear = () => { setInput(''); setMin(''); setMax(''); setFilters({sort:'newest'}); setPage(1); };
  const active = !!(filters.search || filters.kind || filters.minPrice !== undefined || filters.maxPrice !== undefined);
  const types: {value: ProductKind; key: string}[] = [{value:'FOOD',key:'food'},{value:'GOODS',key:'retail'},{value:'SERVICE',key:'services'}];
  return <div className="page-container py-6 sm:py-8">
    <div className="flex flex-wrap items-start justify-between gap-4"><div>
      <p className="discovery-eyebrow"><ShoppingBag size={15}/>{t('web.discovery.catalog')}</p>
      <h1 className="page-heading">{t('web.visual.shopping.title')}</h1>
      <p className="mt-2 max-w-2xl text-sm text-gray-600">{t('web.discovery.shoppingSubtitle')}</p>
    </div><Link href="/businesses" className="btn-secondary"><Store size={17}/>{t('web.discovery.findBusiness')}</Link></div>
    <div className="surface-card mt-5 p-3 sm:p-4">
      <form role="search" onSubmit={e=>{e.preventDefault();update({search:input.trim()||undefined,minPrice:min!==''?Number(min):undefined,maxPrice:max!==''?Number(max):undefined});}} className="shopping-search">
        <label className="shopping-search-main"><span className="sr-only">{t('web.discovery.productSearch')}</span><Search size={19}/><input type="search" value={input} onChange={e=>setInput(e.target.value)} placeholder={t('web.discovery.productSearch')}/></label>
        <label className="shopping-price"><span>{t('web.discovery.minPrice')}</span><input type="number" min="0" step="0.01" value={min} onChange={e=>setMin(e.target.value)} placeholder="R$" /></label>
        <label className="shopping-price"><span>{t('web.discovery.maxPrice')}</span><input type="number" min={min!==''?Number(min):0} step="0.01" value={max} onChange={e=>setMax(e.target.value)} placeholder="R$" /></label>
        <button className="btn-primary"><Search size={18}/>{t('common.actions.search')}</button>
      </form>
    </div>
    <div className="shopping-toolbar">
      <div className="flex min-w-0 gap-2 overflow-x-auto pb-1">
        <button className={'filter-chip '+(!filters.kind?'border-primary-600 bg-primary-50 text-primary-700':'')} onClick={()=>update({kind:undefined})} aria-pressed={!filters.kind}>{t('web.discovery.allProducts')}</button>
        {types.map(x=><button key={x.value} className={'filter-chip '+(filters.kind===x.value?'border-primary-600 bg-primary-50 text-primary-700':'')} onClick={()=>update({kind:x.value})} aria-pressed={filters.kind===x.value}>{t(`web.discovery.${x.key}`)}</button>)}
      </div>
      <label className="shopping-sort"><SlidersHorizontal size={15}/><span className="sr-only">{t('web.discovery.sort')}</span><select aria-label={t('web.discovery.sort')} value={filters.sort} onChange={e=>update({sort:e.target.value as ProductBrowseQuery['sort']})}>
        {(['newest','priceAsc','priceDesc'] as const).map(value=><option key={value} value={value}>{t(`web.discovery.${value}`)}</option>)}
      </select></label>
    </div>
    <div className="mb-4 flex items-center justify-between gap-3"><p className="text-sm text-gray-600" role="status">{query.isPending || query.isPlaceholderData ? t('common.status.loading') : <>{query.data?.meta.total ?? 0} {t('web.discovery.productCount')}</>}</p>{active && <button className="text-sm font-semibold text-primary-700" onClick={clear}>{t('web.listings.clearFilters')}</button>}</div>
    <div className="min-h-[calc(100dvh-8rem)] [overflow-anchor:none]" aria-busy={query.isFetching}>
      {query.isError ? <ErrorMessage onRetry={()=>query.refetch()}/> : query.isPending || query.isPlaceholderData ? <div className="shopping-grid">{Array.from({length:8},(_,i)=><div key={i} className="h-80 animate-pulse rounded-2xl bg-gray-100"/>)}</div>
        : query.data.data.length ? <div className="shopping-grid">{query.data.data.map(product=><ProductCard key={product.id} product={product}/>)}</div>
        : <EmptyState title={t('web.discovery.noProducts')} description={t('web.discovery.noProductsHint')} actionLabel={t('web.listings.clearFilters')} onAction={clear}/>}
    </div>
    <Pagination currentPage={page} totalPages={query.data?.meta.totalPages ?? 1} onPageChange={setPage}/>
  </div>;
}
