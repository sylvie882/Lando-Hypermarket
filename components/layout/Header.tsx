'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Search, ShoppingCart, ChevronDown, X, Home, User, LayoutGrid, Tag, ShoppingBag, MapPin, LogOut, Heart, Package, UserIcon,
  ChevronLeft, ChevronRight, LogIn, UserPlus, Truck, Store, Flame, Menu, Phone, Download
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import debounce from 'lodash/debounce';

interface Category { 
  id: number; 
  name: string; 
  slug: string; 
  is_active: boolean;
  parent_id: number | null;
  order: number;
  children?: Category[];
}

interface UserProfile { id: number; name: string; email: string; phone: string; avatar: string | null; avatar_url?: string | null; role: string; }

const Header: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [location, setLocation] = useState<string>('Detecting...');
  const [deliveryMode, setDeliveryMode] = useState<'scheduled' | 'express'>('scheduled');
  const [isLocating, setIsLocating] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [mobileAccountMenuOpen, setMobileAccountMenuOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<number | null>(null);
  const [headerPromotion, setHeaderPromotion] = useState<any>(null);
  const [storeLogoUrl, setStoreLogoUrl] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const mobileScrollContainerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();

  // Add a refresh trigger that updates when auth state changes
  const [authRefreshKey, setAuthRefreshKey] = useState(0);

  // Listen for auth changes and storage events
  useEffect(() => {
    const handleAuthChange = () => {
      setAuthRefreshKey(prev => prev + 1);
      // Immediately refetch profile when auth changes
      if (isAuthenticated && user) {
        fetchUserProfile();
        fetchCartCount();
      } else {
        setProfile(null);
        setCartCount(0);
      }
    };

    // Listen for custom auth event (you can dispatch this from your login component)
    window.addEventListener('auth-state-changed', handleAuthChange);
    // Also listen for storage events (in case of multi-tab)
    window.addEventListener('storage', handleAuthChange);

    return () => {
      window.removeEventListener('auth-state-changed', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, [isAuthenticated, user]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch user profile with immediate update
  const fetchUserProfile = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setProfile(null);
      return;
    }
    
    try {
      const response = await api.user.getProfile();
      if (response.data?.user) {
        setProfile(response.data.user);
      } else {
        setProfile({ 
          id: user.id, 
          name: user.name || '', 
          email: user.email || '', 
          phone: user.phone || '', 
          avatar: user.avatar || null, 
          role: user.role || 'customer' 
        });
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      setProfile({ 
        id: user.id, 
        name: user.name || '', 
        email: user.email || '', 
        phone: user.phone || '', 
        avatar: user.avatar || null, 
        role: user.role || 'customer' 
      });
    }
  }, [isAuthenticated, user]);

  const fetchCartCount = useCallback(async () => {
    if (!isAuthenticated) { 
      setCartCount(0); 
      return; 
    }
    try { 
      const response = await api.cart.getCount(); 
      setCartCount(Number(response.data?.count || response.data || 0)); 
    } catch { 
      setCartCount(0); 
    }
  }, [isAuthenticated]);

  // Fetch profile and cart whenever auth state changes
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchUserProfile();
      fetchCartCount();
    } else {
      setProfile(null);
      setCartCount(0);
    }
  }, [isAuthenticated, user, authRefreshKey, fetchUserProfile, fetchCartCount]);

  const getLocation = () => {
    setIsLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`);
          const d = await r.json();
          setLocation(d.city || d.locality || d.principalSubdivision || 'Unknown');
        } catch { setLocation('Location detected'); }
        setIsLocating(false);
      }, () => { setLocation('Nairobi, Kenya'); setIsLocating(false); });
    } else { setLocation('Nairobi, Kenya'); setIsLocating(false); }
  };

  useEffect(() => {
    getLocation();
    const savedMode = window.localStorage.getItem('lando_delivery_mode');
    if (savedMode === 'scheduled' || savedMode === 'express') setDeliveryMode(savedMode);
  }, []);

  const selectDeliveryMode = (mode: 'scheduled' | 'express') => {
    setDeliveryMode(mode);
    window.localStorage.setItem('lando_delivery_mode', mode);
  };

  useEffect(() => {
    let active = true;
    api.admin.getStoreBranding().then((response) => { if (active) setStoreLogoUrl(response.data?.logo_url || null); }).catch(() => { if (active) setStoreLogoUrl(null); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    api.promotions.getAll().then((response) => {
      const rows = Array.isArray(response.data) ? response.data : (response.data?.data || []);
      const promotion = rows.find((item: any) => item.is_active && item.is_public);
      if (active) setHeaderPromotion(promotion || null);
    }).catch(() => { if (active) setHeaderPromotion(null); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.categories.getTree();
        const categoriesData = response.data || [];
        const sortedCategories = categoriesData.sort((a: Category, b: Category) => (a.order || 0) - (b.order || 0));
        sortedCategories.forEach((category: Category) => {
          if (category.children && category.children.length > 0) {
            category.children.sort((a: Category, b: Category) => (a.order || 0) - (b.order || 0));
          }
        });
        setCategories(sortedCategories);
      } catch (error) { 
        console.error('Failed to fetch categories:', error);
        setCategories([]); 
      }
    };
    fetchCategories();
  }, []);

  const scrollLeft = () => scrollContainerRef.current?.scrollBy({ left: -200, behavior: 'smooth' });
  const scrollRight = () => scrollContainerRef.current?.scrollBy({ left: 200, behavior: 'smooth' });
  
  const mobileScrollLeft = () => mobileScrollContainerRef.current?.scrollBy({ left: -150, behavior: 'smooth' });
  const mobileScrollRight = () => mobileScrollContainerRef.current?.scrollBy({ left: 150, behavior: 'smooth' });

  const fetchSuggestions = async (query: string) => {
    if (!query.trim() || query.length < 2) { setSuggestions([]); return; }
    setSearchLoading(true); setSearchError(null);
    try {
      const r = await fetch(`https://api.hypermarket.co.ke/api/products/search?query=${encodeURIComponent(query)}`, { headers: { 'Accept': 'application/json' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      const data = Array.isArray(d) ? d : (d.data && Array.isArray(d.data) ? d.data : []);
      setSuggestions(data); setShowSuggestions(data.length > 0);
    } catch (e: any) { setSearchError(e?.message||'Failed'); setSuggestions([]); }
    finally { setSearchLoading(false); }
  };

  const debouncedSearch = useCallback(debounce((q: string) => fetchSuggestions(q), 300), []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value; setSearchQuery(q);
    if (q.length >= 2) { setShowSuggestions(true); debouncedSearch(q); }
    else { setSuggestions([]); setShowSuggestions(false); }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) { router.push(`/products?search=${encodeURIComponent(searchQuery)}`); setSearchQuery(''); setShowSuggestions(false); }
  };

  const handleSuggestionClick = (product: any) => {
    if (isNavigating) return; setIsNavigating(true);
    setShowSuggestions(false); setSearchQuery('');
    router.push(`/products/${product.id}`);
    setTimeout(() => { setSuggestions([]); setIsNavigating(false); }, 500);
  };

  useEffect(() => {
    const fn = (e: MouseEvent) => { if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowSuggestions(false); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  const handleCategoryHover = (categoryId: number) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setHoveredCategory(categoryId);
  };

  const handleCategoryLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setHoveredCategory(null);
    }, 150);
  };

  const getProductImageUrl = (t: string | null) => t ? api.getImageUrl(t, '/images/placeholder.jpg') : '/images/placeholder.jpg';
  const formatPrice = (p: string | number) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(typeof p === 'string' ? parseFloat(p) : p);
  
  // UPDATED: Sign out redirects to homepage instead of login page
  const handleLogout = async () => { 
    try { 
      await logout(); 
      // Redirect to homepage after successful logout
      router.push('/'); 
      setAccountMenuOpen(false); 
      setMobileAccountMenuOpen(false); 
      setProfile(null);
      setAuthRefreshKey(prev => prev + 1);
      // Dispatch event to notify other components
      window.dispatchEvent(new CustomEvent('auth-state-changed'));
    } catch (error) {
      console.error('Logout error:', error);
      // Even if there's an error, try to redirect to homepage
      router.push('/');
    } 
  };
  
  const getAvatarUrl = () => {
    if (avatarError) return '/images/avatar.jpeg';
    const a = profile?.avatar_url || profile?.avatar || user?.avatar;
    if (!a) return '/images/avatar.jpeg';
    if (a.startsWith('http')||a.startsWith('data:')) return a;
    return `https://api.hypermarket.co.ke/storage/${a}`;
  };
  
  const getDisplayName = () => {
    // Use profile name first, fallback to user name
    const name = profile?.name || user?.name || 'Account';
    return name.split(' ')[0];
  };
  
  const getFullName = () => profile?.name || user?.name || 'User';
  const getEmail = () => profile?.email || user?.email || '';
  const hasChildren = (category: Category): boolean => !!category.children && category.children.length > 0;

  return (
    <>
      <header className={`sticky top-0 z-50 bg-white transition-shadow duration-300 ${isScrolled ? 'shadow-md' : ''}`} role="banner">
        {/* CARREFOUR-STYLE DESKTOP HEADER: delivery modes, main search row, departments */}
        <div className="hidden md:block bg-white">
          <div className="mx-auto max-w-[1440px] px-4">
            {/* Delivery modes — selectable fulfilment preference */}
            <div className="flex items-center justify-between gap-4 py-1">
              <div role="group" aria-label="Delivery method" className="inline-flex items-center gap-0 rounded-full bg-[#F3F4F6] p-1">
                <button type="button" onClick={() => selectDeliveryMode('scheduled')}
                  aria-pressed={deliveryMode === 'scheduled'}
                  className={`inline-flex h-11 min-w-[154px] items-center justify-center gap-2 rounded-full px-5 text-sm font-extrabold transition-all duration-200 ${deliveryMode === 'scheduled' ? 'bg-[#004E9A] text-white shadow-sm' : 'bg-transparent text-[#263238] hover:bg-white/70'}`}>
                  <Truck size={21} /> Scheduled
                </button>
                <button type="button" onClick={() => selectDeliveryMode('express')}
                  aria-pressed={deliveryMode === 'express'}
                  className={`inline-flex h-11 min-w-[174px] items-center justify-center gap-2 rounded-full px-5 text-sm font-extrabold transition-all duration-200 ${deliveryMode === 'express' ? 'bg-[#004E9A] text-white shadow-sm' : 'bg-transparent text-[#263238] hover:bg-white/70'}`}>
                  <Store size={21} /> Pick at store
                </button>
              </div>
              <div className="ml-auto flex flex-shrink-0 items-center gap-6 text-[12px] font-semibold text-[#334155]">
                <Link href="/support" className="inline-flex items-center gap-1.5 whitespace-nowrap hover:text-[#004E9A]"><Phone size={14}/> Help &amp; Support</Link>
                {headerPromotion && (
                  <Link href="/checkout" className="inline-flex max-w-[330px] flex-col rounded-lg bg-[#FFF5E8] px-3 py-1.5 leading-tight text-[#8A4B10] hover:bg-[#FDEBD5]" aria-label={`Public promotion ${headerPromotion.code}`}>
                    <span className="text-[10px] font-bold uppercase tracking-wide">{headerPromotion.name}</span>
                    <span className="text-[12px] font-extrabold">{headerPromotion.code} · {headerPromotion.discount_value}{headerPromotion.type === 'percentage' ? '%' : ''} OFF</span>
                    <span className="text-[10px] font-medium">Use this code at checkout</span>
                  </Link>
                )}
                <button type="button" onClick={() => {
                  const promptEvent = (window as any).__landoInstallPrompt;
                  if (promptEvent) {
                    promptEvent.prompt();
                    promptEvent.userChoice.finally(() => { (window as any).__landoInstallPrompt = null; });
                  } else {
                    window.alert('To install Lando, open your browser menu and choose “Install app” or “Add to Home screen”.');
                  }
                }} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#004E9A] hover:text-[#003B6F]">
                  <Download size={15}/> Download Lando App
                </button>
              </div>
            </div>

            {/* Logo, delivery location, search, country, account and cart */}
            <div className={`flex items-center gap-4 transition-all duration-300 ${isScrolled ? "min-h-[54px] py-1" : "min-h-[66px] py-1.5"}`}>
              <Link href="/" className={`flex-shrink-0 transition-all duration-300 ${isScrolled ? "w-[112px]" : "w-[142px]"}`} aria-label="Home">
                <Image src={storeLogoUrl || "/logo10.png"} alt="Lando Hypermarket" width={190} height={64} unoptimized={!!storeLogoUrl} className={`w-full object-contain transition-all duration-300 ${isScrolled ? "h-[36px]" : "h-[46px]"}`} style={{ mixBlendMode: "multiply" }} priority />
              </Link>

              <button onClick={getLocation} className={`flex w-[175px] flex-shrink-0 items-center gap-2 overflow-hidden text-left text-[#26364f] transition-all duration-300 hover:text-[#004E9A] ${isScrolled ? "max-w-0 opacity-0 pointer-events-none" : "max-w-[175px] opacity-100"}`} aria-label="Set delivery location">
                <MapPin size={20} className="flex-shrink-0 text-[#243b70]" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold text-[#34445e]">Deliver to</span>
                  <span className="flex items-center gap-1 text-xs font-extrabold">
                    <span className="max-w-[135px] truncate">{isLocating ? 'Detecting…' : location}</span>
                    <ChevronDown size={13} />
                  </span>
                </span>
              </button>

              <div className={`relative min-w-[220px] flex-1 transition-all duration-300 ${isScrolled ? "mx-1" : ""}`} ref={searchRef}>
                <form onSubmit={handleSearchSubmit} role="search" aria-label="Search products">
                  <div className={`flex items-center overflow-hidden rounded-lg border border-[#334b80] bg-white shadow-sm transition-all duration-300 ${isScrolled ? "h-[46px]" : "h-[42px]"}`}>
                    <input ref={searchInputRef} type="search" placeholder="Search products and groceries…" value={searchQuery}
                      onChange={handleSearchChange} onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                      className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
                      autoComplete="off" aria-autocomplete="list" aria-haspopup="listbox" />
                    <button type="submit" className="flex h-full w-12 flex-shrink-0 items-center justify-center text-[#243b70] hover:bg-slate-50" aria-label="Search">
                      <Search size={20} />
                    </button>
                  </div>
                </form>
                {showSuggestions && (
                  <div className="absolute left-0 right-0 top-full z-[9999] mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-2xl" role="listbox">
                    {searchLoading ? (
                      <div className="px-5 py-6 text-center text-sm text-gray-500">Searching…</div>
                    ) : searchError ? (
                      <div className="px-5 py-4 text-center"><p className="mb-2 text-sm text-red-500">{searchError}</p><button onClick={() => fetchSuggestions(searchQuery)} className="text-sm font-semibold text-[#004E9A]">Retry</button></div>
                    ) : suggestions.length === 0 ? (
                      <div className="px-5 py-4 text-center text-sm text-gray-500">No results for “{searchQuery}”</div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-2 text-xs text-gray-500">
                          <span>{suggestions.length} products found</span>
                          <button onClick={handleSearchSubmit} className="font-bold text-[#004E9A]">View all</button>
                        </div>
                        <div className="max-h-72 overflow-y-auto">
                          {suggestions.map((p: any) => (
                            <button key={p.id} onClick={() => handleSuggestionClick(p)} disabled={isNavigating} className="flex w-full items-center gap-3 border-b border-gray-50 px-4 py-3 text-left hover:bg-blue-50 last:border-0" role="option">
                              <img src={getProductImageUrl(p.thumbnail)} alt={p.name} className="h-11 w-11 rounded object-cover" onError={(e) => { (e.target as HTMLImageElement).src = '/images/placeholder.jpg'; }} />
                              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-gray-900">{p.name}</span><span className="mt-0.5 block text-sm font-bold text-[#D71920]">{formatPrice(p.price)}</span></span>
                              <ChevronRight size={14} className="text-gray-400" />
                            </button>
                          ))}
                        </div>
                        <button onClick={handleSearchSubmit} className="w-full border-t border-gray-100 px-4 py-3 text-sm font-bold text-[#004E9A]">See all results for “{searchQuery}”</button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-shrink-0 items-center gap-4 pl-1">
                <span className="text-xl" aria-label="Kenya">🇰🇪</span>
                {/* Account - Now updates immediately after login */}
              {isAuthenticated && (user || profile) ? (
                <div className="relative flex-shrink-0">
                  <button onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-gray-100 flex-shrink-0 ring-2" style={{ boxShadow: '0 0 0 2px #004E9A' }}>
                      <img src={getAvatarUrl()} alt={getDisplayName()} className="w-full h-full object-cover" onError={() => setAvatarError(true)} />
                    </div>
                    <div className="text-left hidden lg:block">
                      <p className="text-[10px] text-gray-400 leading-none mb-0.5">Hello, {getDisplayName()}</p>
                      <p className="text-xs font-bold text-gray-800">My Account</p>
                    </div>
                    <ChevronDown size={13} className={`text-gray-400 transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`}/>
                  </button>
                  {accountMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setAccountMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
                        <div className="p-4" style={{ background: '#004E9A' }}>
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-full ring-2 ring-white/40 overflow-hidden"><img src={getAvatarUrl()} alt={getFullName()} className="w-full h-full object-cover" onError={() => setAvatarError(true)} /></div>
                            <div className="flex-1 min-w-0"><p className="text-sm font-bold text-white truncate">{getFullName()}</p><p className="text-xs text-white/70 truncate">{getEmail()}</p></div>
                          </div>
                        </div>
                        <div className="p-1.5">
                          {[{href:'/profile',icon:UserIcon,label:'My Profile'},{href:'/orders',icon:Package,label:'My Orders'},{href:'/profile/wishlist',icon:Heart,label:'Wishlist'}].map(item=>(
                            <Link key={item.href} href={item.href} onClick={() => setAccountMenuOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50 rounded-lg transition-colors">
                              <item.icon size={15} className="text-gray-400"/> {item.label}
                            </Link>
                          ))}
                          <div className="border-t border-gray-100 my-1.5"/>
                          <button onClick={handleLogout} className="flex items-center gap-3 w-full px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                            <LogOut size={15}/> Sign Out
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Link href="/auth/login" className="flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-full border-2 transition-all hover:bg-blue-50" style={{ color: '#004E9A', borderColor: '#004E9A' }}>
                    <LogIn size={14}/> Login &amp; Register
                  </Link>
                </div>
              )}

              <Link href="/cart" className="relative flex-shrink-0 flex items-center gap-2.5 rounded-full bg-[#004E9A] text-white px-4 py-2.5 hover:bg-[#14532D] transition-colors shadow-sm" aria-label={`Cart${cartCount > 0 ? ` (${cartCount})` : ''}`}>
                <div className="relative">
                  <ShoppingCart size={21} className="text-white" />
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 text-white text-[10px] font-black rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1" style={{ background: '#D71920' }}>
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </div>
                <div className="hidden lg:block text-left">
                  <p className="text-xs font-bold text-white">Cart · {cartCount}</p>
                </div>
              </Link>
              </div>
            </div>
          </div>
        </div>

        {/* DEPARTMENT NAVIGATION — evenly distributed supermarket departments */}
        <nav className="hidden md:block bg-white" aria-label="Product categories">
          <div className="mx-auto max-w-[1440px] px-4 lg:px-5">
            <div className="flex min-h-[46px] items-stretch justify-between gap-1 overflow-x-auto whitespace-nowrap" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              <Link href="/products" className="inline-flex flex-shrink-0 items-center gap-2 pr-5 text-[14px] font-extrabold text-[#263238] hover:text-[#004E9A]">
                <LayoutGrid size={17} /> All Categories
              </Link>
              <Link href="/deals" className="inline-flex flex-shrink-0 items-center px-3 text-[14px] font-extrabold text-[#263238] hover:text-[#004E9A]">Promotions</Link>
              {categories.filter(category => !category.parent_id).map(category => (
                <Link key={category.id} href={`/categories/${category.slug}`}
                  className={`inline-flex min-w-0 flex-shrink-0 items-center justify-center px-3 text-center text-[14px] font-extrabold tracking-[-0.01em] transition-colors ${pathname === `/categories/${category.slug}` ? 'text-[#004E9A]' : 'text-[#263238] hover:text-[#004E9A]'}`}>
                  {category.name}
                </Link>
              ))}
            </div>
          </div>
        </nav>

        {/* MOBILE HEADER - WITH HORIZONTAL CATEGORIES */}
        <div className="md:hidden bg-white">
          <div className="px-3 pt-2 pb-2">
            <div className="flex items-center justify-between gap-3 mb-3">
              <Link href="/" aria-label="Home" className="flex-shrink-0">
                <Image src={storeLogoUrl || "/logo10.png"} alt="Lando Hypermarket" width={130} height={45} unoptimized={!!storeLogoUrl} className="w-[110px] h-[38px] object-contain" priority />
              </Link>
              <div className="flex min-w-0 items-center gap-3">
                <button onClick={getLocation} className="flex min-w-0 items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-2">
                  <MapPin size={13} style={{ color: '#004E9A' }} className="flex-shrink-0"/>
                  <span className="max-w-[76px] truncate text-xs font-bold text-gray-700">{isLocating ? '…' : location.length > 10 ? location.substring(0, 10) + '…' : location}</span>
                  <ChevronDown size={11} className="text-gray-400"/>
                </button>
                <Link href="/cart" className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#EAF2FB]" aria-label={`Cart (${cartCount})`}>
                  <ShoppingCart size={21} style={{ color: '#004E9A' }}/>
                  {cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[9px] font-black text-white" style={{ background: '#D71920' }}>{cartCount > 99 ? '99+' : cartCount}</span>}
                </Link>
                {isAuthenticated ? (
                  <button onClick={() => setMobileAccountMenuOpen(true)} aria-label="Open profile" className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-full bg-gray-100 ring-2 ring-[#004E9A]">
                    <img src={getAvatarUrl()} alt={getDisplayName()} className="h-full w-full object-cover" onError={() => setAvatarError(true)}/>
                  </button>
                ) : (
                  <Link href="/auth/login" aria-label="Login" className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#004E9A] text-white">
                    <User size={19}/>
                  </Link>
                )}
              </div>
            </div>
            {headerPromotion && (
              <Link href="/checkout" className="mb-3 flex flex-col rounded-lg bg-[#FFF5E8] px-3 py-2 leading-tight text-[#8A4B10]" aria-label={`Public promotion ${headerPromotion.code}`}>
                <span className="text-[9px] font-bold uppercase tracking-wide">{headerPromotion.name}</span>
                <span className="text-[11px] font-extrabold">{headerPromotion.code} · {headerPromotion.discount_value}{headerPromotion.type === 'percentage' ? '%' : ''} OFF</span>
                <span className="text-[9px] font-medium">Use this code at checkout</span>
              </Link>
            )}
            <div className="relative w-full" ref={searchRef}>
              <form onSubmit={handleSearchSubmit} role="search" aria-label="Search products">
                <div className="flex h-12 items-center overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-sm transition focus-within:border-[#004E9A] focus-within:ring-2 focus-within:ring-[#004E9A]/15">
                  <Search size={19} className="ml-4 flex-shrink-0 text-[#64748B]"/>
                  <input type="search" placeholder="Search products and groceries…" value={searchQuery} onChange={handleSearchChange}
                    onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                    className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm font-medium text-gray-800 placeholder:text-gray-400 focus:outline-none" autoComplete="off" aria-autocomplete="list" aria-haspopup="listbox"/>
                  <button type="submit" className="mr-1.5 flex h-9 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#004E9A] text-white" aria-label="Search">
                    <Search size={17}/>
                  </button>
                </div>
              </form>
              {showSuggestions && (
                <div className="absolute left-0 right-0 top-full z-[9999] mt-1 max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-xl">
                  {searchLoading ? <div className="p-4 text-center text-xs text-gray-500">Searching…</div>
                  : searchError ? <div className="p-4 text-center text-xs text-red-500">{searchError}</div>
                  : suggestions.length === 0 ? <div className="p-4 text-center text-xs text-gray-500">No results</div>
                  : <>
                    {suggestions.slice(0,5).map((p: any) => (
                      <button key={p.id} onClick={() => handleSuggestionClick(p)} disabled={isNavigating} className="flex w-full items-center gap-2 border-b border-gray-50 px-3 py-2.5 text-left last:border-0 hover:bg-blue-50">
                        <img src={getProductImageUrl(p.thumbnail)} alt={p.name} className="h-9 w-9 rounded object-cover" onError={(e)=>{(e.target as HTMLImageElement).src='/images/placeholder.jpg';}}/>
                        <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-gray-900">{p.name}</span><span className="text-xs font-black text-[#D71920]">{formatPrice(p.price)}</span></span>
                      </button>
                    ))}
                    <button onClick={handleSearchSubmit} className="w-full border-t border-gray-100 px-3 py-2.5 text-center text-xs font-bold text-[#004E9A]">View all products</button>
                  </>}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Account Drawer */}
      {mobileAccountMenuOpen && isAuthenticated && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileAccountMenuOpen(false)}/>
          <div className="absolute right-0 top-0 bottom-0 w-4/5 max-w-sm bg-white shadow-2xl overflow-y-auto">
            <div className="p-6 pt-8 relative" style={{ background: '#004E9A' }}>
              <button onClick={() => setMobileAccountMenuOpen(false)} className="absolute top-4 right-4 w-7 h-7 bg-white/20 rounded-full flex items-center justify-center text-white"><X size={14}/></button>
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full ring-2 ring-white/40 overflow-hidden"><img src={getAvatarUrl()} alt={getFullName()} className="w-full h-full object-cover" onError={() => setAvatarError(true)}/></div>
                <div><p className="font-bold text-white">{getFullName()}</p><p className="text-xs text-white/70">{getEmail()}</p></div>
              </div>
            </div>
            <div className="p-4 space-y-1">
              {[{href:'/profile',icon:UserIcon,label:'My Profile'},{href:'/orders',icon:Package,label:'My Orders'},{href:'/profile/wishlist',icon:Heart,label:'Wishlist'}].map(item=>(
                <Link key={item.href} href={item.href} onClick={() => setMobileAccountMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded text-gray-700 hover:bg-blue-50 font-semibold transition-colors">
                  <item.icon size={18} className="text-gray-400"/> {item.label}
                </Link>
              ))}
              <div className="border-t border-gray-100 my-2"/>
              <button onClick={handleLogout} className="flex items-center gap-3 w-full px-4 py-3 rounded text-red-600 hover:bg-red-50 font-semibold transition-colors">
                <LogOut size={18}/> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Categories Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}/>
          <div className="absolute left-0 top-0 bottom-0 w-4/5 max-w-sm bg-white shadow-2xl overflow-y-auto">
            <div className="p-5">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-lg font-black text-gray-900">All Categories</h2>
                <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 hover:bg-gray-100 rounded-full"><X size={18}/></button>
              </div>
              <div className="space-y-0.5">
                {categories.length > 0 ? categories.map(c=>(
                  <div key={c.id}>
                    <Link href={`/categories/${c.slug}`} onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between px-4 py-3 rounded text-sm font-semibold text-gray-700 hover:bg-blue-50 hover:text-[#004E9A] transition-colors">
                      {c.name} 
                      {hasChildren(c) && <ChevronRight size={14} className="text-gray-300"/>}
                    </Link>
                  </div>
                )) : <div className="text-gray-400 px-4 py-3 text-sm">Loading…</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-[100] block bg-white border-t border-gray-200 shadow-[0_-4px_14px_rgba(0,0,0,0.08)] md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)', transform: 'translateZ(0)' }} aria-label="Main navigation">
        <div className="flex min-h-[60px] justify-around items-center px-1 py-1">
          {[{href:'/',icon:Home,label:'Home'},{href:'/products',icon:ShoppingBag,label:'Shop'},{href:'/deals',icon:Flame,label:'Deals',accent:true}].map(item=>(
            <Link key={item.href} href={item.href}
              className={`flex flex-col items-center py-1 px-3 rounded transition-all ${pathname===item.href?'text-[#004E9A]':item.accent?'text-red-600':'text-gray-500'}`}>
              <item.icon size={20}/> <span className="text-[10px] mt-0.5 font-bold">{item.label}</span>
            </Link>
          ))}
          <button onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center py-1 px-3 rounded transition-all ${mobileMenuOpen?'text-[#004E9A]':'text-gray-500'}`}>
            <LayoutGrid size={20}/> <span className="text-[10px] mt-0.5 font-bold">Categories</span>
          </button>
          {isAuthenticated ? (
            <button onClick={() => setMobileAccountMenuOpen(true)}
              className={`flex flex-col items-center py-1 px-3 rounded transition-all ${pathname==='/profile'?'text-[#004E9A]':'text-gray-500'}`}>
              <div className="w-5 h-5 rounded-full overflow-hidden ring-1 ring-gray-200 mb-0.5">
                <img src={getAvatarUrl()} alt="Profile" className="w-full h-full object-cover" onError={() => setAvatarError(true)}/>
              </div>
              <span className="text-[10px] font-bold">Profile</span>
            </button>
          ) : (
            <Link href="/auth/login" className="flex flex-col items-center py-1 px-3 text-gray-500">
              <User size={20}/> <span className="text-[10px] mt-0.5 font-bold">Login</span>
            </Link>
          )}
        </div>
      </nav>

      <style jsx global>{`
        @media (max-width: 768px) { body { padding-bottom: calc(72px + env(safe-area-inset-bottom, 0px)); } }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </>
  );
};

export default Header;