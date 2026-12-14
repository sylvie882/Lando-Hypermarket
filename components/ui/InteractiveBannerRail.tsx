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
    <section className="mx-auto w-full max-w-[1440px] px-2 pt-3 pb-0 sm:px-6 sm:py-12 lg:px-8" aria-label="Explore campaign collections">
      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden">
        {items.map((item) => {
          const href = item.button_link || (item.category_slug ? `/categories/${item.category_slug}` : '/products');
          return (
            <Link
              key={item.id}
              href={href}
              onClick={() => api.banners.trackClick(item.id).catch(console.error)}
              className="block min-w-0 shrink-0 snap-start"
              style={{ flex: '0 0 calc((100% - 1rem) / 3)' }}
              aria-label={`Explore ${item.title}`}
            >
              <div className="relative aspect-[848/1088] overflow-hidden bg-[#f7f7f5]">
                <img src={imageUrl(item)} alt={item.title} loading="lazy" className="block h-full w-full object-contain object-center" />
              </div>
            </Link>
          );
        })}
      </div>
      <div className="hidden grid-cols-3 gap-x-5 gap-y-9 md:grid lg:grid-cols-4 lg:gap-x-6">
        {items.map((item) => {
          const href = item.button_link || (item.category_slug ? `/categories/${item.category_slug}` : '/products');
          return (
            <Link key={item.id} href={href} onClick={() => api.banners.trackClick(item.id).catch(console.error)} className="group block min-w-0" aria-label={`Explore ${item.title}`}>
              <div className="relative aspect-[848/1088] overflow-hidden bg-[#f7f7f5]">
                <img src={imageUrl(item)} alt={item.title} loading="lazy" className="block h-full w-full object-contain object-center" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default InteractiveBannerRail;
