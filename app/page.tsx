'use client';

import React, { useEffect, useState, useCallback } from 'react';
import BannerCarousel from '@/components/ui/BannerCarousel';
import PromoBanners from '@/components/ui/PromoBanners';
import TopCategories from '@/components/ui/TopCategories';
import FeaturedProducts from '@/components/ui/FeaturedProducts';
import WoodenUtensilsPage from '@/components/ui/WoodenUtensils';
import HandicraftsPage from '@/components/ui/Handicrafts';
import NewArrivals from '@/components/ui/NewArrivals';
import PersonalizedRecommendations from '@/components/ui/PersonalizedRecommendations';
import ProductsPage from '@/components/ui/ProductsPage';
import OffersTickerStrip from '@/components/ui/OffersTickerStrip';
import { api } from '@/lib/api';

import {
  ArrowUp, MessageCircle, MessageSquare, X
} from 'lucide-react';
import Link from 'next/link';

interface OfferItem {
  id: number;
  name: string;
  price: string;
  badge: string;
}

const HomePage: React.FC = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [offers, setOffers] = useState<OfferItem[]>([]);

  const whatsappNumber = '+254716354589';
  const whatsappMessage = encodeURIComponent('Hello! I have a question about your products.');
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Fetch featured products for the offers ticker
  useEffect(() => {
    api.products.getFeatured()
      .then((res) => {
        const data = res.data?.data ?? res.data ?? [];
        const mapped: OfferItem[] = data
          .filter((p: any) => p.is_active && p.is_featured)
          .map((p: any) => ({
            id: p.id,
            name: p.name,
            price: `KES ${Number(p.final_price).toLocaleString()}`,
            badge: p.discounted_price ? 'SALE' : 'FEATURED',
          }));
        setOffers(mapped);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Intersection observer for reveal animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-fade-up');
            entry.target.classList.remove('section-hidden');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.07, rootMargin: '0px 0px -40px 0px' }
    );

    const sections = document.querySelectorAll('.reveal-section');
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-white pb-20 md:pb-0">
      {/* Storefront hero — campaign banners remain admin-managed */}
      <section className="pt-2 md:pt-4 pb-3 overflow-hidden">
        <div className="mx-auto px-4 sm:px-6 lg:px-12 w-full">
          {offers.length > 0 && <OffersTickerStrip offers={offers} />}
          <BannerCarousel
            height={{ mobile: '280px', desktop: '460px' }}
            rounded={false}
          />
        </div>
      </section>

      {/* Everyday shopping benefits */}
      <section className="border-y border-gray-100 bg-[#F5FAF6]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12 py-3 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-gray-800"><span className="text-[#166534]">✦</span><span>Fresh picks, every day</span></div>
          <div className="flex items-center gap-2.5 text-sm font-semibold text-gray-800"><span className="text-[#166534]">✓</span><span>Secure checkout</span></div>
          <div className="flex items-center gap-2.5 text-sm font-semibold text-gray-800"><span className="text-[#166534]">▣</span><span>Pay with M-Pesa</span></div>
          <div className="flex items-center gap-2.5 text-sm font-semibold text-gray-800"><span className="text-[#166534]">⌖</span><span>Convenient local delivery</span></div>
        </div>
      </section>

      {/* Shop by department */}
      <div className="reveal-section section-hidden pt-7 md:pt-10">
        <TopCategories limit={12} showHeader={true} />
      </div>

      {/* Live campaigns and offers managed from admin */}
      <div className="reveal-section section-hidden">
        <PromoBanners limit={15} />
      </div>

      {/* Popular products */}
      <div className="reveal-section section-hidden">
        <FeaturedProducts limit={12} showHeader={true} title="Popular in store" />
      </div>

      {/* Recently added products */}
      <div className="reveal-section section-hidden">
        <NewArrivals limit={24} showHeader={true} />
      </div>

      {/* Browse the full catalogue */}
      <div className="reveal-section section-hidden mt-2">
        <ProductsPage />
      </div>

      {/* Personalised shopping */}
      <div className="reveal-section section-hidden">
        <PersonalizedRecommendations
          title="Picked for you"
          limit={12}
          showHeader={true}
          showStrategy={false}
        />
      </div>

      {/* Specialist departments */}
      <div className="reveal-section section-hidden">
        <HandicraftsPage />
      </div>
      <div className="reveal-section section-hidden">
        <WoodenUtensilsPage />
      </div>

      {/* ── Floating Action Buttons ── */}
      <div className="fixed bottom-20 md:bottom-6 right-4 z-40 flex flex-col items-end gap-3">
        {/* Chat Button */}
        <button
          onClick={() => setShowChatModal(!showChatModal)}
          className="group relative w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-full shadow-xl transition-all duration-300 hover:scale-110 active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
            boxShadow: '0 8px 24px rgba(59, 130, 246, 0.4)'
          }}
          aria-label="Chat with us"
        >
          <span className="absolute inset-0 rounded-full animate-ping bg-blue-400 opacity-40"></span>
          <MessageCircle className="text-white" size={20} fill="white" />
        </button>

        {/* Scroll to Top Button */}
        <button
          onClick={scrollToTop}
          className={`w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-full shadow-xl transition-all duration-300 hover:scale-110 active:scale-95 ${
            showScrollTop ? 'opacity-100 scale-100' : 'opacity-0 scale-75 pointer-events-none'
          }`}
          style={{
            background: 'linear-gradient(135deg, #004E9A, #003B6F)',
            boxShadow: '0 8px 24px rgba(0, 78, 154, 0.4)'
          }}
          aria-label="Scroll to top"
        >
          <ArrowUp className="text-white" size={20} />
        </button>
      </div>

      {/* Chat Modal */}
      {showChatModal && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity duration-300"
            onClick={() => setShowChatModal(false)}
          />
          
          <div className="fixed bottom-28 md:bottom-32 right-4 z-50 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl overflow-hidden animate-slide-up">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <MessageCircle className="text-white" size={20} fill="white" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Chat with us</h3>
                  <p className="text-xs text-blue-100">We typically reply within minutes</p>
                </div>
              </div>
              <button
                onClick={() => setShowChatModal(false)}
                className="p-1 hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={20} className="text-white" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              <p className="text-gray-600 text-sm leading-relaxed">
                👋 Hello! How can we help you today? Choose your preferred way to connect with us:
              </p>
              
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-3 rounded-xl bg-green-50 hover:bg-green-100 transition-all duration-200 group border border-green-200"
                onClick={() => setShowChatModal(false)}
              >
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                  <MessageSquare size={22} className="text-white" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">WhatsApp Chat</div>
                  <div className="text-xs text-gray-500">Fastest response • Available 24/7</div>
                </div>
                <ArrowUp size={16} className="text-green-600 opacity-0 group-hover:opacity-100 transition-opacity rotate-45" />
              </a>

              <a
                href="tel:+254716354589"
                className="flex items-center gap-4 p-3 rounded-xl bg-blue-50 hover:bg-blue-100 transition-all duration-200 group border border-blue-200"
                onClick={() => setShowChatModal(false)}
              >
                <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                  <MessageCircle size={22} className="text-white" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">Call Support</div>
                  <div className="text-xs text-gray-500">Speak directly with our team</div>
                </div>
                <ArrowUp size={16} className="text-blue-600 opacity-0 group-hover:opacity-100 transition-transform rotate-45" />
              </a>

              <a
                href="mailto:support@example.com"
                className="flex items-center gap-4 p-3 rounded-xl bg-purple-50 hover:bg-purple-100 transition-all duration-200 group border border-purple-200"
                onClick={() => setShowChatModal(false)}
              >
                <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                  <MessageCircle size={22} className="text-white" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">Email Us</div>
                  <div className="text-xs text-gray-500">We'll respond within 24 hours</div>
                </div>
                <ArrowUp size={16} className="text-purple-600 opacity-0 group-hover:opacity-100 transition-transform rotate-45" />
              </a>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-100">
              <p className="text-xs text-gray-500 text-center">
                Our support team is available 24/7 to assist you
              </p>
            </div>
          </div>
        </>
      )}

      <style jsx global>{`
        .section-hidden { opacity: 0; transform: translateY(22px); }
        .animate-fade-up { animation: fadeUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(22px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        
        .animate-slide-up {
          animation: slideUp 0.3s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default HomePage;