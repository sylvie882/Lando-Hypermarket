'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ArrowRight, ShoppingBasket } from 'lucide-react';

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

  useEffect(() => {
    let active = true;
    api.categories.getTree()
      .then((response) => {
        const roots: CategoryData[] = Array.isArray(response.data) ? response.data : [];
        if (active) setCategories(roots.filter(c => c.is_active).sort((a,b) => (a.order || 0) - (b.order || 0)).slice(0, limit));
      })
      .catch(error => {
        console.error('Failed to load homepage departments:', error);
        if (active) setCategories([]);
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [limit]);

  const imageUrl = (path?: string | null) => {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    const clean = path.replace(/^\//, '').replace(/^storage\//, '');
    return api.getImageUrl(clean, '');
  };

  return (
    <section className={`mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-6 ${className}`}>
      {showHeader && <div className="mb-5 flex items-end justify-between border-b border-gray-200 pb-3">
        <div><p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#166534]">Explore the store</p>
          <h2 className="text-xl font-extrabold tracking-tight text-[#172033] md:text-2xl">Shop by department</h2></div>
        <Link href="/categories" className="inline-flex items-center gap-1 text-sm font-bold text-[#166534] hover:text-[#14532d]">All categories <ArrowRight size={15}/></Link>
      </div>}

      {isLoading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({length:6}).map((_,i)=><div key={i} className="h-36 animate-pulse rounded-md bg-gray-100 md:h-44"/>)}
      </div> : categories.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 lg:gap-4">
        {categories.map(category => {
          const src=imageUrl(category.image);
          return <Link key={category.id} href={`/categories/${category.slug}`} className="group min-w-0 overflow-hidden rounded-md border border-[#edf0ed] bg-white transition-shadow hover:shadow-md">
            <div className="flex h-32 items-center justify-center bg-[#f7f9f7] p-3 sm:h-36 md:h-40">
              {src ? <img src={src} alt={category.name} loading="lazy" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"/> : <ShoppingBasket size={34} className="text-[#166534]"/>}
            </div>
            <div className="flex min-h-11 items-center justify-between gap-2 px-3 py-2">
              <span className="line-clamp-2 text-sm font-bold text-[#263449] group-hover:text-[#166534]">{category.name}</span>
              <ArrowRight size={14} className="flex-shrink-0 text-gray-400 group-hover:text-[#166534]"/>
            </div>
          </Link>;
        })}
      </div> : null}
    </section>
  );
};

export default TopCategories;
