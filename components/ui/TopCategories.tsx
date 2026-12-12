'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

interface CategoryData {
  id: number;
  name: string;
  slug: string;
  image?: string | null;
  parent_id?: number | null;
  order?: number;
  is_active: boolean;
}

interface TopCategoriesProps {
  limit?: number;
  showHeader?: boolean;
  className?: string;
  autoSlideInterval?: number;
}

const TopCategories: React.FC<TopCategoriesProps> = ({ limit = 12, showHeader = true, className = '' }) => {
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    api.categories.getTree()
      .then((response) => {
        let payload: any = response.data;
        for (let depth = 0; depth < 4; depth++) {
          if (Array.isArray(payload)) break;
          if (!payload || typeof payload !== 'object') { payload = []; break; }
          payload = payload.data ?? payload.categories ?? payload.items;
        }
        const roots: CategoryData[] = Array.isArray(payload) ? payload : [];
        if (active) setCategories(roots.filter(c => c.is_active === true || c.is_active === 1 || c.is_active === '1' || c.is_active === 'true')
          .sort((a,b) => (a.order || 0) - (b.order || 0)).slice(0, limit));
      })
      .catch(error => {
        console.error('Failed to load homepage departments:', error);
        if (active) setCategories([]);
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [limit]);

  const imageUrl = (category: CategoryData) => {
    const item = category as any;
    const path = [item.image_url, item.image, item.thumbnail_url, item.thumbnail, item.icon_url, item.image_path]
      .find(value => typeof value === 'string' && value.trim().length > 0);
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return api.getImageUrl(path, '');
    const clean = path.replace(/^\//, '').replace(/^storage\//, '');
    return api.getImageUrl(clean, '');
  };

  const scroll = (direction: 'left' | 'right') => {
    railRef.current?.scrollBy({ left: direction === 'left' ? -420 : 420, behavior: 'smooth' });
  };

  return (
    <section className={`mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-6 ${className}`}>
      {showHeader && (
        <div className="mb-4 flex items-end justify-between pb-1">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#166534]">Explore the store</p>
            <h2 className="text-xl font-extrabold tracking-tight text-[#172033] md:text-2xl">Shop by department</h2>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/categories" className="inline-flex items-center gap-1 text-sm font-bold text-[#166534] hover:text-[#14532d]">All categories <ArrowRight size={15}/></Link>
            <div className="hidden items-center gap-1 sm:flex">
              <button type="button" onClick={() => scroll('left')} aria-label="Scroll categories left" className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:border-[#166534] hover:text-[#166534]"><ChevronLeft size={17}/></button>
              <button type="button" onClick={() => scroll('right')} aria-label="Scroll categories right" className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:border-[#166534] hover:text-[#166534]"><ChevronRight size={17}/></button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex gap-5 overflow-hidden">
          {Array.from({length:7}).map((_,i)=><div key={i} className="h-36 w-28 flex-none animate-pulse bg-gray-100/60 sm:w-36 md:h-40 md:w-40"/>)}
        </div>
      ) : categories.length > 0 ? (
        <div ref={railRef} className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-5 md:gap-6">
          {categories.map(category => {
            const src = imageUrl(category);
            return (
              <Link key={category.id} href={`/categories/${category.slug}`} className="group w-[112px] flex-none snap-start overflow-hidden rounded-md border border-gray-200 bg-white transition-colors hover:border-gray-300 sm:w-[140px] md:w-[156px]">
                <div className="flex h-28 items-center justify-center bg-transparent p-1 sm:h-32 md:h-36">
                  {src ? <img src={src} alt={category.name} loading="lazy" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"/> : <span className="text-2xl font-semibold text-gray-300">{category.name.slice(0,1)}</span>}
                </div>
                <div className="flex min-h-10 items-center justify-center px-1 py-2 text-center">
                  <span className="line-clamp-2 text-xs font-semibold text-[#263449] group-hover:text-[#166534] sm:text-sm">{category.name}</span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : null}
    </section>
  );
};

export default TopCategories;
