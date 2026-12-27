'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function HorizontalRail({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const { t } = useTranslation();
  const update = () => { const e = ref.current; if (e) setEdges({ start: e.scrollLeft < 2, end: e.scrollLeft + e.clientWidth >= e.scrollWidth - 2 }); };
  useEffect(() => { update(); const observer = new ResizeObserver(update); if (ref.current) observer.observe(ref.current); return () => observer.disconnect(); }, [children]);
  const move = (direction: number) => { const e = ref.current; e?.scrollBy({ left: direction * e.clientWidth * 0.8, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return (
    <div className="relative min-w-0">
      <div ref={ref} role="region" aria-label={label} className="horizontal-rail" onScroll={update}>{children}</div>
      {!edges.start && <button type="button" onClick={() => move(-1)} className="icon-button absolute -left-3 top-1/3 hidden h-9 w-9 border border-gray-200 bg-white shadow-sm md:flex" aria-label={t('web.visual.rail.previous')}><ChevronLeft className="h-4 w-4" /></button>}
      {!edges.end && <button type="button" onClick={() => move(1)} className="icon-button absolute -right-3 top-1/3 hidden h-9 w-9 border border-gray-200 bg-white shadow-sm md:flex" aria-label={t('web.visual.rail.next')}><ChevronRight className="h-4 w-4" /></button>}
    </div>
  );
}
