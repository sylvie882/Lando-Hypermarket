'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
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
  type?: string | null;
  is_active?: boolean | number | string;
};

const unwrapBanners = (response: any): InteractiveBanner[] => {
  let value = response?.data ?? response;
  for (let depth = 0; depth < 5; depth++) {
    if (Array.isArray(value)) return value;
    if (!value || typeof value !== 'object') return [];
    value = value.data ?? value.banners ?? value.items ?? value.results ?? [];
  }
  return Array.isArray(value) ? value : [];
};

const InteractiveBannerRail: React.FC = () => {
  const [items, setItems] = useState<InteractiveBanner[]>([]);
  const [ready, setReady] = useState(false);

  const loadBanners = useCallback(async () => {
    try {
      let records: InteractiveBanner[] = [];
      try {
        records = unwrapBanners(await api.banners.getInteractive(60));
      } catch (error) {
        console.warn('Interactive banner endpoint unavailable; trying the public banner feed.', error);
      }

      if (!records.length) {
        records = unwrapBanners(await api.banners.getAll({ type: 'interactive', limit: 60 }));
      }

      const visible = records
        .filter((item) => {
          const image = item?.image_url || item?.image || item?.desktop_image_url || item?.desktop_image;
          const active = item?.is_active;
          return item && String(item.type || 'interactive').toLowerCase() === 'interactive'
            && active !== false && active !== 0 && active !== '0'
            && Boolean(item.title?.trim()) && Boolean(image);
        })
        .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

      setItems(visible);
    } catch (error) {
      console.error('Failed to load interactive campaign tiles:', error);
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

  const imageUrl = useCallback((item: InteractiveBanner) => {
    // Use the original desktop campaign artwork first. Mobile artwork is only a fallback;
    // it may be a separately cropped mobile creative and should not replace the full image.
    const source = item.desktop_image_url || item.image_url || item.image || item.desktop_image || item.mobile_image_url || item.mobile_image || '';
    return api.getImageUrl(source, '/images/placeholder-banner.jpg');
  }, []);

  if (!ready || items.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-9 sm:px-6 sm:py-12 lg:px-8" aria-label="Explore campaign collections">
      <header className="mx-auto mb-7 max-w-3xl text-center sm:mb-9">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#166534]">Discover more</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-[#172033] sm:text-3xl">Choose better for you</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-gray-600 sm:text-base">
          Explore collections and discover more ways to shop what you love.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
        {items.map((item) => {
          const href = item.button_link || (item.category_slug ? `/categories/${item.category_slug}` : '/products');
          return (
            <Link
              key={item.id}
              href={href}
              onClick={() => api.banners.trackClick(item.id).catch(console.error)}
              className="group block min-w-0"
              aria-label={`Explore ${item.title}`}
            >
              <div className="relative aspect-[848/1088] overflow-hidden bg-[#f7f7f5]">
                <img
                  src={imageUrl(item)}
                  alt={item.title}
                  loading="lazy"
                  className="block h-full w-full object-contain object-center"
                />
              </div>
              <div className="pt-3 text-center">
                <h3 className="text-sm font-bold text-[#172033] transition-colors group-hover:text-[#166534] sm:text-base">{item.title}</h3>
                {item.subtitle && <p className="mt-1 text-xs leading-5 text-gray-500 sm:text-sm">{item.subtitle}</p>}
                <span className="mt-2 inline-block border-b border-current pb-0.5 text-xs font-semibold text-[#166534] sm:text-sm">Explore</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default InteractiveBannerRail;
