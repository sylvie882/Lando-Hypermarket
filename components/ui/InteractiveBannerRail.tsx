'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';

type InteractiveBanner = {
  id: number;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  image?: string | null;
  image_url?: string | null;
  mobile_image_url?: string | null;
  mobile_image?: string | null;
  button_link?: string | null;
  category_slug?: string | null;
  order?: number;
};

const unwrapBanners = (response: any): InteractiveBanner[] => {
  let value = response?.data ?? response;
  for (let depth = 0; depth < 4; depth++) {
    if (Array.isArray(value)) return value;
    if (!value || typeof value !== 'object') return [];
    value = value.data ?? value.banners ?? value.items ?? value.results ?? [];
  }
  return Array.isArray(value) ? value : [];
};

const InteractiveBannerRail: React.FC = () => {
  const [items, setItems] = useState<InteractiveBanner[]>([]);
  const [ready, setReady] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);

  const loadBanners = useCallback(async () => {
    try {
      let records: InteractiveBanner[] = [];
      try {
        records = unwrapBanners(await api.banners.getInteractive(30));
      } catch (error) {
        console.warn('Interactive banner endpoint unavailable; trying the public banner feed.', error);
      }

      // The general public feed is a compatible fallback for deployments where
      // the dedicated interactive endpoint has not yet been deployed.
      if (!records.length) {
        records = unwrapBanners(await api.banners.getAll({ type: 'interactive', limit: 30 }));
      }

      const visible = records
        .filter((item: any) => {
          const image = item?.image_url || item?.image || item?.desktop_image_url || item?.desktop_image;
          return item && String(item.type || 'interactive').toLowerCase() === 'interactive'
            && item.is_active !== false && item.is_active !== 0 && item.is_active !== '0'
            && item.title && image;
        })
        .map((item: any) => ({
          ...item,
          image: item.image || item.desktop_image || item.image_url || item.desktop_image_url,
          image_url: item.image_url || item.desktop_image_url || item.image || item.desktop_image,
          mobile_image_url: item.mobile_image_url || item.mobile_image || null,
        }))
        .sort((a: any, b: any) => Number(a.order || 0) - Number(b.order || 0));

      setItems(visible);
    } catch (error) {
      console.error('Failed to load interactive banners:', error);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const refresh = () => { if (mounted) void loadBanners(); };
    refresh();
    const interval = window.setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => {
      mounted = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
    };
  }, [loadBanners]);

  const imageUrl = useCallback((item: InteractiveBanner) =>
    api.getImageUrl(item.image_url || item.image || '', '/images/placeholder-banner.jpg'), []);
  const scroll = (direction: -1 | 1) =>
    railRef.current?.scrollBy({ left: direction * 300, behavior: 'smooth' });
  const duplicated = useMemo(() => items.length > 3 ? [...items, ...items] : items, [items]);

  if (!ready || items.length === 0) return null;

  return (
    <section className="relative mx-auto w-full max-w-[1440px] px-3 py-3 sm:px-5 lg:px-6" aria-label="Featured offers">
      <div className="group relative">
        <div ref={railRef} className="interactive-banner-rail flex gap-3 overflow-x-auto scroll-smooth pb-1" style={{ scrollbarWidth: 'none' }}>
          {duplicated.map((item, index) => {
            const href = item.button_link || (item.category_slug ? `/categories/${item.category_slug}` : '/products');
            return (
              <Link key={`${item.id}-${index}`} href={href}
                onClick={() => api.banners.trackClick(item.id).catch(console.error)}
                className="interactive-banner-card group/card relative isolate flex h-[160px] w-[250px] flex-none items-end overflow-hidden rounded-xl bg-[#EAF2FB] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:h-[180px] sm:w-[285px] lg:h-[200px]">
                <picture className="absolute inset-0 -z-20 h-full w-full">
                  {item.mobile_image_url && <source media="(max-width: 639px)" srcSet={api.getImageUrl(item.mobile_image_url, '/images/placeholder-banner.jpg')} />}
                  <img src={imageUrl(item)} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover/card:scale-110" />
                </picture>
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071B32]/85 via-[#071B32]/20 to-transparent" />
                <div className="flex w-full items-end justify-between gap-2 p-3 text-white">
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-sm font-extrabold leading-tight sm:text-base">{item.title}</p>
                    {item.subtitle && <p className="mt-1 line-clamp-1 text-[11px] font-medium text-white/90 sm:text-xs">{item.subtitle}</p>}
                  </div>
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-white/95 text-[#004E9A] transition-transform duration-300 group-hover/card:translate-x-1"><ChevronRight size={18}/></span>
                </div>
                <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-[#004E9A] shadow-sm"><Sparkles size={13}/></span>
              </Link>
            );
          })}
        </div>
        {items.length > 2 && (
          <>
            <button type="button" onClick={() => scroll(-1)} aria-label="Scroll offers left" className="absolute -left-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-[#004E9A] shadow-md transition hover:scale-105 md:flex"><ChevronLeft size={20}/></button>
            <button type="button" onClick={() => scroll(1)} aria-label="Scroll offers right" className="absolute -right-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-[#004E9A] shadow-md transition hover:scale-105 md:flex"><ChevronRight size={20}/></button>
          </>
        )}
      </div>
      <style jsx>{`
        .interactive-banner-rail::-webkit-scrollbar { display: none; }
        .interactive-banner-card { animation: banner-arrive .65s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes banner-arrive { from { opacity: 0; transform: translateY(12px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @media (prefers-reduced-motion: reduce) { .interactive-banner-card { animation: none; transition: none; } }
      `}</style>
    </section>
  );
};

export default InteractiveBannerRail;
