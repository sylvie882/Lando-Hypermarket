'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Product } from '@/types';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ShoppingCart, Heart, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

interface ProductCardProps {
  product: Product;
  showActions?: boolean;
  onViewTrack?: (productId: number) => void;
  hideFeaturedBadge?: boolean;
  hideDiscountLabel?: boolean;
}

const wishlistCheckCache = new Map<number, { timestamp: number; result: boolean; promise?: Promise<boolean> }>();

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  showActions = true,
  onViewTrack,
  hideFeaturedBadge = false,
  hideDiscountLabel = false,
}) => {
  const { isAuthenticated } = useAuth();
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isAddingToWishlist, setIsAddingToWishlist] = useState(false);
  const [inWishlist, setInWishlist] = useState(false);
  const [hasCheckedWishlist, setHasCheckedWishlist] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageSrc, setImageSrc] = useState('/images/placeholder.jpg');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const finalPrice = product.final_price || product.discounted_price || product.price || 0;
  const price = product.price ? parseFloat(String(product.price)) : 0;
  const finalPriceNum = finalPrice ? parseFloat(String(finalPrice)) : 0;

  const discountPercentage = useMemo(
    () =>
      price > 0 && finalPriceNum < price
        ? Math.round(((price - finalPriceNum) / price) * 100)
        : 0,
    [price, finalPriceNum]
  );

  const stockQuantity = product.stock_quantity
    ? typeof product.stock_quantity === 'number'
      ? product.stock_quantity
      : parseInt(String(product.stock_quantity))
    : 0;
  const isInStock =
    product.is_in_stock !== undefined ? Boolean(product.is_in_stock) : stockQuantity > 0;
  const isNewProduct = Boolean(
    (product as any).is_new || (product as any).isNew || (product as any).new_arrival
  );

  const checkWishlistStatus = useCallback(
    async (productId: number) => {
      if (!isAuthenticated || hasCheckedWishlist) return;
      const cached = wishlistCheckCache.get(productId);
      const now = Date.now();
      if (cached && now - cached.timestamp < 30000) {
        setInWishlist(cached.result);
        setHasCheckedWishlist(true);
        return;
      }
      try {
        const promise = (async () => {
          try {
            const r = await api.wishlist.check(productId);
            const val = r.data?.in_wishlist || r.data?.is_in_wishlist || false;
            wishlistCheckCache.set(productId, { timestamp: Date.now(), result: val, promise: undefined });
            return val;
          } catch {
            return false;
          }
        })();
        wishlistCheckCache.set(productId, { timestamp: now, result: false, promise: promise });
        const result = await promise;
        setInWishlist(result);
        setHasCheckedWishlist(true);
      } catch {
        setInWishlist(false);
      }
    },
    [isAuthenticated, hasCheckedWishlist]
  );

  useEffect(() => {
    if (isAuthenticated && product.id && !hasCheckedWishlist) {
      const t = setTimeout(() => checkWishlistStatus(product.id), Math.random() * 300);
      return () => clearTimeout(t);
    }
  }, [isAuthenticated, product.id, hasCheckedWishlist, checkWishlistStatus]);

  const formatKSH = useCallback((amount: any) => {
    const n = amount ? parseFloat(String(amount)) : 0;
    if (isNaN(n) || n <= 0) return 'Kshs 0';
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(n);
  }, []);

  const imageUrl = useMemo(() => {
    const item = product as any;
    const candidates = [
      item.main_image, item.image_url, item.thumbnail_url, item.thumbnail,
      item.image, item.image_path, item.photo_url, item.product_image,
      ...(Array.isArray(item.images) ? item.images : []),
      ...(Array.isArray(item.product_images) ? item.product_images : []),
    ];
    const imageValue = candidates.find((value: any) =>
      (typeof value === 'string' && value.trim().length > 0) ||
      (value && typeof value === 'object' && [value.url, value.image_url, value.path, value.original_url]
        .some((url: any) => typeof url === 'string' && url.trim().length > 0))
    );
    const imagePath = typeof imageValue === 'string'
      ? imageValue.trim()
      : imageValue?.url || imageValue?.image_url || imageValue?.path || imageValue?.original_url;
    if (!imagePath) return '/images/placeholder.jpg';
    const resolved = api.getImageUrl(String(imagePath), '/images/placeholder.jpg');
    const ts = product.updated_at ? new Date(product.updated_at).getTime() : Date.now();
    return `${resolved}${resolved.includes('?') ? '&' : '?'}t=${ts}`;
  }, [product, product.updated_at]);

  useEffect(() => {
    setImageError(false);
    setImageLoaded(false);
    setImageSrc(imageUrl);
  }, [product.id, imageUrl]);

  const handleAddToCart = async () => {
    // Guest carts are supported by the API through the persistent X-Guest-Id header.
    if (!isInStock) { toast.error('Product is out of stock'); return; }
    setIsAddingToCart(true);
    try {
      const minimumOrderAmount = 100;
      const unitPrice = Number(finalPriceNum);
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        throw new Error('This product has an invalid price');
      }

      // Top up the quantity of the product being added so the basket reaches
      // the KSh 100 minimum. Existing basket value is included in the calculation.
      const cartResponse = await api.cart.get();
      const cartData = cartResponse.data?.cart ?? cartResponse.data;
      const currentSubtotal = (cartData?.items || []).reduce((sum: number, item: any) => {
        return sum + Number(item.price || 0) * Number(item.quantity || 0);
      }, 0);
      const shortfall = Math.max(0, minimumOrderAmount - currentSubtotal);
      const quantityToAdd = Math.max(1, Math.ceil(shortfall / unitPrice));

      if (quantityToAdd > stockQuantity) {
        throw new Error(`Only ${stockQuantity} available. Add other products to reach the KSh 100 minimum.`);
      }

      await api.cart.addItem({ product_id: product.id, quantity: quantityToAdd });
      window.dispatchEvent(new Event('cart:itemAdded'));
      toast.success(
        quantityToAdd > 1
          ? `${quantityToAdd} × ${product.name} added to meet the KSh 100 minimum.`
          : `${product.name} added to cart!`,
        { icon: '🛒' }
      );
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Failed to add to cart');
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleAddToWishlist = async () => {
    if (!isAuthenticated) { toast.error('Please login to add items to wishlist'); return; }
    setIsAddingToWishlist(true);
    try {
      if (inWishlist) {
        await api.wishlist.remove(product.id);
        setInWishlist(false);
        wishlistCheckCache.delete(product.id);
        setHasCheckedWishlist(false);
        toast.success('Removed from wishlist');
      } else {
        await api.wishlist.add(product.id);
        setInWishlist(true);
        wishlistCheckCache.set(product.id, { timestamp: Date.now(), result: true });
        toast.success('Added to wishlist!', { icon: '❤️' });
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Failed to update wishlist');
    } finally {
      setIsAddingToWishlist(false);
    }
  };

  const isPriority = product.id < 10;

  return (
    <article
      className="group relative flex h-full flex-col border border-gray-200 rounded-sm bg-white transition-colors duration-200 ease-out hover:border-gray-300"
      style={{
        borderRadius: '3px',
        boxShadow: 'none',
        transform: 'none',
        overflow: 'hidden',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      itemScope
      itemType="https://schema.org/Product"
    >
      {/* Image Section */}
      <div className="relative w-full aspect-square overflow-hidden bg-white">

        {/* Discount Badge */}
        {discountPercentage > 0 && (
          <div className="absolute top-2 left-2 z-30">
            <span
              className="text-[10px] sm:text-xs font-black px-2 py-1 text-white"
              style={{ background: '#D71920', borderRadius: '4px' }}
            >
              -{discountPercentage}%
            </span>
          </div>
        )}

        {/* New Badge */}
        {isNewProduct && (
          <div className="absolute top-2 left-2 z-30">
            <span
              className="text-[10px] sm:text-xs font-black px-2 py-1 text-white"
              style={{ background: '#166534', borderRadius: '4px' }}
            >
              NEW
            </span>
          </div>
        )}

        {/* Featured Badge */}
        {product.is_featured && !hideFeaturedBadge && !isNewProduct && discountPercentage === 0 && (
          <div className="absolute top-2 left-2 z-30">
            <span
              className="text-[9px] sm:text-[11px] font-black px-2 py-1"
              style={{ background: '#FFD100', color: '#1a1a2e', borderRadius: '4px' }}
            >
              FEATURED
            </span>
          </div>
        )}

        {/* Bestseller Badge */}
        {(product as any).is_bestseller && (
          <div className="absolute top-2 right-2 z-30">
            <span
              className="text-[9px] sm:text-[11px] font-black px-2 py-1"
              style={{ background: '#FFD100', color: '#1a1a2e', borderRadius: '4px' }}
            >
              ★ BEST
            </span>
          </div>
        )}

        {/* Wishlist Button */}
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleAddToWishlist(); }}
          disabled={isAddingToWishlist}
          className={`absolute top-2 right-2 z-30 p-1.5 rounded-full bg-white shadow-md border transition-all duration-200 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 ${
            inWishlist
              ? 'border-red-200 text-red-500'
              : 'border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-200'
          }`}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {isAddingToWishlist ? (
            <div className="w-3 h-3 rounded-full border-2 border-red-300 border-t-red-500 animate-spin" />
          ) : (
            <Heart size={13} className={inWishlist ? 'fill-red-500' : ''} />
          )}
        </button>

        {/* Product Image */}
        <Link
          href={`/products/${product.id}`}
          className="block w-full h-full"
          onClick={() => onViewTrack?.(product.id)}
        >
          {!imageLoaded && !imageError && (
            <div className="absolute inset-0 bg-[#F7FAF7] animate-pulse" />
          )}
          <div
            className={`w-full h-full transition-all duration-300 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            } ${isHovered ? 'scale-105' : 'scale-100'}`}
          >
            <Image
              src={imageSrc}
              unoptimized
              alt={product.name || 'Product'}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 16vw"
              className="object-contain p-3 sm:p-4 transition-transform duration-300"
              onLoad={() => setImageLoaded(true)}
              onError={() => {
                if (imageSrc !== '/images/placeholder.jpg') {
                  setImageSrc('/images/placeholder.jpg');
                  setImageLoaded(false);
                } else {
                  setImageError(true);
                  setImageLoaded(true);
                }
              }}
              loading={isPriority ? undefined : 'lazy'}
              priority={isPriority}
              quality={85}
            />
          </div>
        </Link>



        {/* Hover Add to Cart (Full Width) - Hidden when plus icon is shown */}
        <div
          className={`absolute bottom-0 left-0 right-0 z-40 transition-all duration-300 ease-out ${
            isHovered && isInStock ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
          }`}
          style={{ 
            pointerEvents: isHovered && isInStock ? 'auto' : 'none', 
            padding: '12px 16px 16px 16px',
            display: 'none' // Hide the full-width button
          }}
        >
          <button
            onClick={handleAddToCart}
            disabled={isAddingToCart || !isInStock}
            className="w-full py-3 px-4 font-semibold text-sm flex items-center justify-center gap-2 hover:gap-3 shadow-lg transition-all duration-200"
            style={{
              background: '#E3000B',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: isAddingToCart || !isInStock ? 'not-allowed' : 'pointer',
              opacity: isAddingToCart || !isInStock ? 0.7 : 1,
            }}
            onMouseEnter={(e) => { if (!isAddingToCart && isInStock) e.currentTarget.style.background = '#004E9A'; }}
            onMouseLeave={(e) => { if (!isAddingToCart && isInStock) e.currentTarget.style.background = '#E3000B'; }}
            aria-label={!isInStock ? 'Out of stock' : `Add ${product.name} to cart`}
          >
            {isAddingToCart ? (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                <span>Adding to Cart...</span>
              </>
            ) : (
              <>
                <ShoppingCart size={16} />
                <span>{!isInStock ? 'Out of Stock' : 'Add to Cart'}</span>
              </>
            )}
          </button>
        </div>

        {/* Out of Stock Overlay */}
        {!isInStock && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/80 backdrop-blur-[1px]">
            <span className="text-xs font-bold px-3 py-1.5 bg-white rounded-lg border border-gray-200 text-gray-600 shadow-sm">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col px-3 sm:px-3.5 pt-2.5 pb-3 bg-white">
        
        {/* Product Name */}
        <Link
          href={`/products/${product.id}`}
          onClick={() => onViewTrack?.(product.id)}
          className="block mb-2"
        >
          <h3
            className="text-xs sm:text-sm font-semibold text-gray-800 leading-snug line-clamp-2 hover:text-blue-700 transition-colors"
            itemProp="name"
          >
            {product.name || 'Unnamed Product'}
          </h3>
        </Link>

        {/* Price */}
        <div className="mb-0" itemProp="offers" itemScope itemType="https://schema.org/Offer">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span
              className="text-base sm:text-lg font-black text-gray-900"
              itemProp="price"
              content={String(finalPriceNum)}
            >
              {formatKSH(finalPriceNum)}
            </span>
            <meta itemProp="priceCurrency" content="KES" />
            {finalPriceNum < price && price > 0 && (
              <span className="text-[10px] sm:text-xs line-through text-gray-400">
                {formatKSH(price)}
              </span>
            )}
          </div>
          {discountPercentage > 0 && !hideDiscountLabel && (
            <span
              className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded"
              style={{ background: '#FFF1F1', color: '#D71920' }}
            >
              SAVE {discountPercentage}%
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center justify-end gap-1.5">
          <Link
            href={`/products/${product.id}`}
            onClick={() => onViewTrack?.(product.id)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            aria-label={`View ${product.name}`}
          >
            <Eye size={14} />
          </Link>
          {isInStock && (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleAddToCart(); }}
              disabled={isAddingToCart}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#166534] bg-white text-[#166534] hover:bg-[#166534] hover:text-white disabled:opacity-60"
              aria-label="Add to cart"
            >
              {isAddingToCart ? (
                <div className="h-3 w-3 rounded-full border-2 border-current/30 border-t-current animate-spin" />
              ) : (
                <ShoppingCart size={14} />
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;