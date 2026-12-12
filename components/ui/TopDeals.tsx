'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Product } from '@/types';
import ProductCard from '@/components/ui/ProductCard';

interface TopDealsProps {
  limit?: number;
  showHeader?: boolean;
  className?: string;
}

const TopDeals: React.FC<TopDealsProps> = ({ limit = 12, showHeader = true, className = '' }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadDeals = async () => {
      try {
        const [featuredResponse, latestResponse] = await Promise.all([
          api.products.getFeatured(),
          api.products.getAll({ per_page: Math.max(limit * 3, 36), sort: 'created_at', order: 'desc' }),
        ]);
        const unwrap = (response: any): Product[] => {
          const payload = response?.data?.data ?? response?.data ?? [];
          return Array.isArray(payload) ? payload : [];
        };
        const merged = [...unwrap(featuredResponse), ...unwrap(latestResponse)];
        const unique = Array.from(new Map(merged.map(product => [product.id, product])).values());
        const deals = unique.filter(product => {
          const regular = Number(product.price || 0);
          const sale = Number(product.final_price || product.discounted_price || regular);
          return regular > 0 && sale > 0 && sale < regular;
        }).sort((a, b) => {
          const saleA = Number(a.final_price || a.discounted_price);
          const saleB = Number(b.final_price || b.discounted_price);
          const discountA = (Number(a.price) - saleA) / Number(a.price);
          const discountB = (Number(b.price) - saleB) / Number(b.price);
          return discountB - discountA;
        }).slice(0, limit);
        if (active) setProducts(deals);
      } catch (error) {
        console.error('Failed to load top deals:', error);
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDeals();
    return () => { active = false; };
  }, [limit]);

  if (!loading && products.length === 0) return null;

  return (
    <section className={`bg-white ${className}`}>
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-6">
        {showHeader && (
          <div className="mb-5 border-b border-gray-200 pb-3">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#D71920]">Limited-time savings</p>
            <h2 className="text-xl font-extrabold tracking-tight text-gray-900 md:text-2xl">Top deals</h2>
          </div>
        )}
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {Array.from({length:6}).map((_,i)=><div key={i} className="animate-pulse"><div className="aspect-square bg-gray-100"/><div className="mt-3 h-3 w-3/4 bg-gray-100"/><div className="mt-2 h-4 w-1/2 bg-gray-100"/></div>)}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {products.map(product => <ProductCard key={product.id} product={product} hideFeaturedBadge={true}/>)}
          </div>
        )}
      </div>
    </section>
  );
};

export default TopDeals;
