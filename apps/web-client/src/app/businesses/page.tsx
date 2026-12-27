'use client';
import { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Clock, Search, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { businessesApi } from '@/lib/api/businesses';
import { categoriesApi } from '@/lib/api/search';
import { BusinessCard } from '@/components/businesses/BusinessCard';
import { Pagination } from '@/components/common/Pagination';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { groupedCategories } from '@/types';

export default function BusinessesPage() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const params = useSearchParams();
  const page = Math.max(1,Number(params.get('page'))||1);
  const categoryId = params.get('category')||'';
  const search = params.get('q')||'';
  const type = params.get('type')||'';
  const open = params.get('open')==='1';
  const [input,setInput] = useState(search);
  const categories = useQuery({queryKey:['categories',i18n.language],queryFn:()=>categoriesApi.getAll({lang:i18n.language})});
  const query = useQuery({placeholderData: keepPreviousData, queryKey:['businesses',page,categoryId,search,type,open,i18n.language],queryFn:()=>businessesApi.getAll({page,limit:12,status:'VERIFIED',...(categoryId?{categoryId}:{}),...(search?{search}:{}),...(type?{type}:{}),...(open?{openNow:'true'}:{})})});
  const update = (key:string,value:string) => {
    const next=new URLSearchParams(params.toString());
    if(value)next.set(key,value);else next.delete(key);
    if(key!=='page')next.delete('page');
    router.push('/businesses?'+next.toString(), { scroll: key === 'page' });
  };
  return <div className="page-container py-6 sm:py-8">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="page-heading">{t('navigation.businesses')}</h1><p className="mt-2 text-sm text-gray-600">{t('common.businesses.subtitle')}</p></div><Link href="/shopping" className="btn-secondary"><ShoppingBag className="h-4 w-4" />{t('web.visual.shopping.title')}</Link></div>
    <div className="surface-card mt-5 p-3 sm:p-4"><form role="search" onSubmit={e=>{e.preventDefault();update('q',input.trim());}} className="flex gap-2"><input className="input-field" type="search" value={input} onChange={e=>setInput(e.target.value)} placeholder={t('common.businesses.searchPlaceholder')} aria-label={t('common.businesses.searchPlaceholder')} /><button className="btn-primary" aria-label={t('common.actions.search')}><Search className="h-5 w-5" /></button></form>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <select className="input-field" value={categoryId} onChange={e=>update('category',e.target.value)} aria-label={t('common.listings.categoryLabel')}><option value="">{t('common.businesses.allCategories')}</option>{groupedCategories(categories.data||[]).map(c=><option key={c.id} value={c.id}>{c.parentId?'— ':''}{c.name}</option>)}</select>
        <select className="input-field" value={type} onChange={e=>update('type',e.target.value)} aria-label={t('web.visual.business.type')}><option value="">{t('web.visual.business.allTypes')}</option>{(['RESTAURANT','RETAIL','SERVICE','PROFESSIONAL','ENTERTAINMENT','HEALTH','EDUCATION','OTHER'] as const).map(value=><option key={value} value={value}>{t(`mobile.enums.businessType.${value}`)}</option>)}</select>
        <button type="button" onClick={()=>update('open',open?'':'1')} aria-pressed={open} className={open?'btn-primary':'btn-secondary'}><Clock className="h-4 w-4" />{t('common.openStatus.openNow')}</button>
      </div>
    </div>
    <div className="min-h-[calc(100dvh-8rem)] [overflow-anchor:none]">
    {(query.isError||categories.isError) && <div className="mt-4"><ErrorMessage onRetry={()=>{query.refetch();categories.refetch();}} /></div>}
    {query.isPending ? <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({length:6},(_,i)=><div key={i} className="h-72 animate-pulse rounded-2xl bg-gray-100" aria-busy="true" />)}</div> : query.data?.data.length ? <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{query.data.data.map(b=><BusinessCard key={b.id} business={b} />)}</div> : !query.isError && <EmptyState title={open?t('common.openStatus.noneOpen'):undefined} />}
    </div>
    <Pagination currentPage={page} totalPages={query.data?.meta.totalPages||1} onPageChange={p=>update('page',String(p))} />
  </div>;
}
