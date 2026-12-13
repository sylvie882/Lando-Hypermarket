'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';

type InteractiveBanner = {
  id: number;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  image?: string | null;
  image_url?: string | null;
  desktop_image?: string | null;
  desktop_image_url?: string | null;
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
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);

  const loadBanners = useCallback(async () => {
    try {
      let records: InteractiveBanner[] = [];
      try {
        records = unwrapBanners(await api.banners.getInteractive(30));
      } catch (error) {
        console.warn('Interactive banner endpoint unavailable; trying the public banner feed.', error);
      }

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
      setActiveIndex(0);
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
    api.getImageUrl(item.image || item.desktop_image || item.image_url || item.desktop_image_url || '', '/images/placeholder-banner.jpg'), []);

  const scrollToIndex = useCallback((index: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const cards = rail.querySelectorAll<HTMLElement>('[data-banner-card]');
    const target = cards[index];
    if (!target) return;
    rail.scrollTo({ left: target.offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
    setActiveIndex(index);
  }, []);

  const move = useCallback((direction: -1 | 1) => {
    if (!items.length) return;
    const next = (activeIndex + direction + items.length) % items.length;
    scrollToIndex(next);
  }, [activeIndex, items.length, scrollToIndex]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || items.length < 2) return;
    let frame = 0;
    const updateActive = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const cards = rail.querySelectorAll<HTMLElement>('[data-banner-card]');
        if (!cards.length) return;
        const current = Array.from(cards).reduce((best, card, index) => {
          const distance = Math.abs(card.offsetLeft - cards[0].offsetLeft - rail.scrollLeft);
          return distance < best.distance ? { index, distance } : best;
        }, { index: 0, distance: Number.POSITIVE_INFINITY });
        setActiveIndex(current.index);
      });
    };
    rail.addEventListener('scroll', updateActive, { passive: true });
    return () => {
      rail.removeEventListener('scroll', updateActive);
      cancelAnimationFrame(frame);
    };
  }, [items.length]);

  useEffect(() => {
    if (paused || items.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => {
        const next = (current + 1) % items.length;
        const rail = railRef.current;
        const cards = rail?.querySelectorAll<HTMLElement>('[data-banner-card]');
        const target = cards?.[next];
        if (rail && target && cards?.[0]) {
          rail.scrollTo({ left: target.offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
        }
        return next;
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  if (!ready || items.length === 0) return null;

  return (
    <section className="relative mx-auto w-full max-w-[1440px] px-3 py-3 sm:px-5 lg:px-6" aria-label="Promotional banners">
      <div
        className="group relative"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
        }}
      >
        <div
          ref={railRef}
          className="interactive-banner-rail flex items-start gap-3 overflow-x-auto scroll-smooth pb-1"
          style={{ scrollbarWidth: 'none', scrollSnapType: 'x mandatory' }}
          aria-live="off"
        >
          {items.map((item) => {
            const href = item.button_link || (item.category_slug ? `/categories/${item.category_slug}` : '/products');
            return (
              <Link
                key={item.id}
                href={href}
                data-banner-card
                onClick={() => api.banners.trackClick(item.id).catch(console.error)}
                className="interactive-banner-card block h-auto w-[calc((100%-12px)/2)] flex-none snap-start overflow-visible rounded-xl bg-transparent transition-opacity duration-300 hover:opacity-95 sm:w-[calc((100%-24px)/3)] lg:w-[calc((100%-36px)/4)]"
              >
                <img
                  src={imageUrl(item)}
                  alt={item.title}
                  loading="lazy"
                  className="!m-0 block h-auto w-full rounded-xl"
                  style={{ height: 'auto', objectFit: 'initial' }}
                />
              </Link>
            );
          })}
        </div>

        {items.length > 1 && (
          <>
            <button type="button" onClick={() => move(-1)} aria-label="Previous promotional banner" className="absolute -left-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-[#004E9A] shadow-md transition hover:scale-105 md:flex">
              <ChevronLeft size={20} />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Next promotional banner" className="absolute -right-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-[#004E9A] shadow-md transition hover:scale-105 md:flex">
              <ChevronRight size={20} />
            </button>
            <div className="mt-2 flex items-center justify-center gap-1.5" aria-label="Choose promotional banner">
              {items.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToIndex(index)}
                  aria-label={`Go to promotional banner ${index + 1}`}
                  aria-current={activeIndex === index ? 'true' : undefined}
                  className={`h-1.5 rounded-full transition-all duration-300 ${activeIndex === index ? 'w-6 bg-[#004E9A]' : 'w-1.5 bg-gray-300 hover:bg-gray-500'}`}
                />
              ))}
            </div>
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
