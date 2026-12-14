'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';

interface Banner {
  id: number;
  title: string;
  subtitle: string | null;
  description: string | null;
  image: string;
  mobile_image: string | null;
  button_text: string | null;
  button_link: string | null;
  order: number;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
  type: 'homepage' | 'category' | 'promotional' | 'sidebar';
  category_slug: string | null;
  clicks: number;
  impressions: number;
  created_at: string;
  updated_at: string;
  image_url: string;
  mobile_image_url: string | null;
}

interface BannerCarouselProps {
  height?: {
    mobile?: string;
    desktop?: string;
  };
  rounded?: boolean;
  autoPlay?: boolean;
  interval?: number;
}

const BannerCarousel: React.FC<BannerCarouselProps> = ({
  rounded = true,
  autoPlay = true,
  interval = 6000
}) => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isHovering, setIsHovering] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [windowWidth, setWindowWidth] = useState(0);
  const [isZoomingOut, setIsZoomingOut] = useState(false);

  useEffect(() => {
    setMounted(true);
    setWindowWidth(window.innerWidth);
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchBanners = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await api.banners.getHomepage();
      let bannerData: Banner[] = [];
      let payload: any = response.data;
      for (let depth = 0; depth < 4; depth++) {
        if (Array.isArray(payload)) { bannerData = payload; break; }
        if (!payload || typeof payload !== 'object') break;
        payload = payload.data ?? payload.banners ?? payload.items;
      }
      if (!bannerData.length && Array.isArray(payload)) bannerData = payload;
      const activeBanners = bannerData
        .filter(banner => banner.is_active)
        .sort((a, b) => a.order - b.order);
      setBanners(activeBanners);
      setActiveIndex(0);
      activeBanners.forEach(banner => {
        api.banners.trackImpression(banner.id).catch(console.error);
      });
    } catch (error) {
      console.error('Failed to fetch homepage banners:', error);
      setBanners([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const getImageUrl = (banner: Banner, isMobile = false): string => {
    const candidates = isMobile
      ? [banner.mobile_image_url, banner.mobile_image, banner.image_url, banner.image, (banner as any).banner_image, (banner as any).image_path]
      : [banner.image_url, banner.image, banner.mobile_image_url, banner.mobile_image, (banner as any).banner_image, (banner as any).image_path];
    const imagePath = candidates.find(value => typeof value === 'string' && value.trim().length > 0);
    if (!imagePath) return '/images/placeholder-banner.jpg';
    try {
      const parsed = new URL(imagePath, window.location.origin);
      const storageIndex = parsed.pathname.indexOf('/storage/');
      if (storageIndex >= 0) {
        return api.getImageUrl(parsed.pathname.slice(storageIndex), '/images/placeholder-banner.jpg');
      }
    } catch {
      // Continue with the API helper for relative storage paths.
    }
    return api.getImageUrl(imagePath, '/images/placeholder-banner.jpg');
  };

  const nextSlide = useCallback(() => {
    if (banners.length <= 1 || isAnimating) return;
    setIsZoomingOut(true);
    setIsAnimating(true);
    setTimeout(() => {
      setActiveIndex(prev => (prev + 1) % banners.length);
      setIsZoomingOut(false);
      if (banners[activeIndex]) api.banners.trackClick(banners[activeIndex].id).catch(console.error);
      setTimeout(() => setIsAnimating(false), 300);
    }, 700);
  }, [banners, isAnimating, activeIndex]);

  const prevSlide = useCallback(() => {
    if (banners.length <= 1 || isAnimating) return;
    setIsZoomingOut(true);
    setIsAnimating(true);
    setTimeout(() => {
      setActiveIndex(prev => (prev - 1 + banners.length) % banners.length);
      setIsZoomingOut(false);
      if (banners[activeIndex]) api.banners.trackClick(banners[activeIndex].id).catch(console.error);
      setTimeout(() => setIsAnimating(false), 300);
    }, 700);
  }, [banners, isAnimating, activeIndex]);

  const handleBannerClick = useCallback((bannerId: number) => {
    api.banners.trackClick(bannerId).catch(console.error);
  }, []);

  const goToSlide = (index: number) => {
    if (index === activeIndex || isAnimating) return;
    setIsZoomingOut(true);
    setIsAnimating(true);
    setTimeout(() => {
      setActiveIndex(index);
      setIsZoomingOut(false);
      setTimeout(() => setIsAnimating(false), 300);
    }, 700);
  };

  useEffect(() => {
    if (!autoPlay || isHovering || banners.length <= 1 || isAnimating) return;
    const intervalId = setInterval(nextSlide, interval);
    return () => clearInterval(intervalId);
  }, [banners.length, autoPlay, isHovering, interval, nextSlide, isAnimating]);

  const desktopHeight = windowWidth > 0 ? Math.max(150, Math.min(windowWidth * (250 / 1440), 250)) : 250;

  const carouselStyle: React.CSSProperties = {
    width: '100%',
    maxWidth: '2172px',
    height: windowWidth > 0 && windowWidth < 768 ? 'clamp(120px, 38vw, 160px)' : `${desktopHeight}px`
  };

  const shellClass = `relative mx-auto overflow-hidden bg-gradient-to-r from-[#E67E22]/20 via-[#F8FAF5] to-[#E67E22]/20 ${rounded ? 'rounded-2xl md:rounded-3xl' : ''}`;

  if (isLoading || !mounted) {
    return <div className={`${shellClass} animate-pulse`} style={carouselStyle} />;
  }

  if (banners.length === 0) {
    return (
      <div className={`${shellClass} flex items-center justify-center bg-gradient-to-r from-[#003B6F] to-[#004E9A] text-center text-white`} style={carouselStyle}>
        <p className="px-6 text-xl font-extrabold sm:text-2xl">Good choices. Great prices.</p>
      </div>
    );
  }

  const isMobile = windowWidth < 768;

  return (
    <div
      className="relative group mx-auto w-full overflow-hidden"
      style={{ maxWidth: '2172px', borderRadius: '12px' }}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <div className="relative h-[clamp(120px,38vw,160px)] w-full overflow-hidden shadow-xl md:h-auto" style={{ height: isMobile ? undefined : `${desktopHeight}px`, borderRadius: rounded ? '12px' : '0px' }}>
        {banners.map((banner, index) => {
          const isActive = index === activeIndex;
          const isNext = index === (activeIndex + 1) % banners.length;
          const isPrev = index === (activeIndex - 1 + banners.length) % banners.length;
          if (!isActive && !isNext && !isPrev) return null;
          let opacity = 0;
          let scale = 1;
          let zIndex = 0;
          if (isActive) {
            opacity = isZoomingOut ? 0 : 1;
            scale = isZoomingOut ? 1.1 : 1;
            zIndex = 20;
          } else if (isNext || isPrev) {
            opacity = isZoomingOut ? 1 : 0;
            scale = isZoomingOut ? 1 : 0.95;
            zIndex = 10;
          }
          return (
            <div
              key={banner.id}
              className="absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]"
              style={{ opacity, transform: `scale(${scale})`, zIndex, pointerEvents: isActive ? 'auto' : 'none' }}
            >
              <BannerSlide
                banner={banner}
                imageUrl={getImageUrl(banner, isMobile)}
                isActive={isActive}
                onTrackClick={handleBannerClick}
              />
            </div>
          );
        })}
        {banners.length > 1 && (
          <>
            <button onClick={prevSlide} disabled={isAnimating} className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-30 flex h-12 w-12 md:h-16 md:w-16 items-center justify-center rounded-full border border-gray-200 bg-white text-[#004E9A] shadow-lg transition-all duration-200 hover:scale-105 hover:bg-gray-50 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Previous slide">
              <ChevronLeft size={28} className="md:w-9 md:h-9" strokeWidth={2.5} />
            </button>
            <button onClick={nextSlide} disabled={isAnimating} className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-30 flex h-12 w-12 md:h-16 md:w-16 items-center justify-center rounded-full border border-gray-200 bg-white text-[#004E9A] shadow-lg transition-all duration-200 hover:scale-105 hover:bg-gray-50 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Next slide">
              <ChevronRight size={28} className="md:w-9 md:h-9" strokeWidth={2.5} />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const BannerSlide: React.FC<{
  banner: Banner;
  imageUrl: string;
  isActive: boolean;
  onTrackClick: (id: number) => void;
}> = ({ banner, imageUrl, isActive, onTrackClick }) => {
  const getBannerLink = (): string => {
    if (banner.button_link) return banner.button_link;
    if (banner.category_slug) return `/categories/${banner.category_slug}`;
    return '/products';
  };

  return (
    <Link
      href={getBannerLink()}
      onClick={() => onTrackClick(banner.id)}
      className="absolute inset-0 block h-full w-full group/slide"
    >
      <img
        src={imageUrl}
        alt={banner.title || 'Lando promotional banner'}
        loading={isActive ? 'eager' : 'lazy'}
        fetchPriority={isActive ? 'high' : 'auto'}
        className="absolute inset-0 block h-full w-full bg-white object-contain"
        onError={event => {
          const image = event.currentTarget;
          if (image.dataset.fallbackApplied !== 'true') {
            image.dataset.fallbackApplied = 'true';
            image.src = '/images/placeholder-banner.jpg';
          }
        }}
      />
    </Link>
  );
};

export default BannerCarousel;
