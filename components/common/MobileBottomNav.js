'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  LayoutGrid,
  ShoppingBag,
  Search,
  User,
  X,
  PhoneCall,
  MessageCircle,
  Truck,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Check,
  ExternalLink,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { useSiteContentStore } from '@/store/siteContentStore';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [productList, setProductList] = useState([]);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [addedSearchId, setAddedSearchId] = useState(null);

  const searchInputRef = useRef(null);

  const openCart = useCartStore((state) => state.openCart);
  const items = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const lastAddedItem = useCartStore((state) => state.lastAddedItem);

  const [cartBadgeAnimate, setCartBadgeAnimate] = useState(false);

  // Trigger bounce animation when item is added to cart
  useEffect(() => {
    if (lastAddedItem) {
      setCartBadgeAnimate(true);
      const timer = setTimeout(() => setCartBadgeAnimate(false), 1400);
      return () => clearTimeout(timer);
    }
  }, [lastAddedItem]);

  const { user, logout, checkAuth } = useAuthStore();
  const { content } = useSiteContentStore();
  const rawCategories = content?.categories;
  const navCategories = (
    Array.isArray(rawCategories)
      ? rawCategories
      : (rawCategories && typeof rawCategories === 'object')
        ? Object.values(rawCategories)
        : []
  ).filter((c) => c.id !== 'all' && c.slug !== 'all').slice(0, 6);

  const helpline = content?.settings?.helpline || content?.hero?.helpline || '01320-761176';
  // Normalize Bengali digits (০-৯) to English digits (0-9) for standard tel: and wa.me protocols
  const bnToEn = (str) =>
    (str || '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  const rawHelpline = bnToEn(helpline);
  const helplineDigits = rawHelpline.replace(/[^\d+]/g, '') || '01320761176';
  const cleanPhoneWithoutCountry = helplineDigits.replace(/^\+?88/, '');
  const whatsappNumber = cleanPhoneWithoutCountry.startsWith('0')
    ? '88' + cleanPhoneWithoutCountry
    : cleanPhoneWithoutCountry.length === 10
      ? '880' + cleanPhoneWithoutCountry
      : helplineDigits.startsWith('88')
        ? helplineDigits
        : '8801320761176';

  useEffect(() => {
    setMounted(true);
    checkAuth();
  }, [checkAuth]);

  // Lock body scroll when modals are open
  useEffect(() => {
    if (searchModalOpen || accountModalOpen || chatModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [searchModalOpen, accountModalOpen, chatModalOpen]);

  // Auto-focus search input when search modal opens
  useEffect(() => {
    if (searchModalOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [searchModalOpen]);

  // Close modals on route change
  useEffect(() => {
    setSearchModalOpen(false);
    setAccountModalOpen(false);
    setChatModalOpen(false);
  }, [pathname]);

  const totalItems = mounted
    ? items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  // Fetch live products for search
  useEffect(() => {
    fetch('/api/products')
      .then((res) => res.json())
      .then((data) => {
        if (data && Array.isArray(data.products)) {
          setProductList(data.products);
        }
      })
      .catch(() => { });
  }, []);

  const totalPrice = mounted
    ? items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    : 0;

  // Search results calculation
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return productList
      .filter((p) => {
        return (
          p.name?.toLowerCase().includes(q) ||
          p.nameEn?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.categoryName?.toLowerCase().includes(q) ||
          p.shortDescription?.toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [searchQuery, productList]);

  const popularSearches = [
    'সুন্দরবনের মধু',
    'গাওয়া ঘি',
    'সরিষার তেল',
    'ক্ষীর সন্দেশ',
    'কম্বো অফার',
    'চিয়া সিড',
  ];

  // Don't show bottom nav on admin panel
  if (pathname.startsWith('/admin')) {
    return null;
  }

  const handleOpenMobileMenu = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('open-mobile-menu'));
    }
  };

  const handleHomeClick = (e) => {
    if (pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchModalOpen(false);
    router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  // Never render mobile bottom nav on admin panel
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <>
      {/* ═════════════════════════════════════════════════════════════════
          ১. ফ্লোটিং সাইড কার্ট উইজেট (Floating Side Cart Pill on Right Edge)
          প্রোডাক্ট ডিটেইলস পেজে লেখা ঢেকে যেন না যায়, তাই এই পেজে হাইড রাখা হলো
          ═════════════════════════════════════════════════════════════════ */}
      {!pathname.startsWith('/products/') && (
        <aside
          onClick={openCart}
          aria-label="Open Cart Drawer"
          className={`fixed right-0 top-[52%] -translate-y-1/2 z-40 flex flex-col items-center justify-center bg-[#00000052] hover:bg-black active:scale-95 text-white px-2 sm:px-2.5 py-3 rounded-l-2xl shadow-2xl border-y border-l border-amber-300/40 cursor-pointer transition-all duration-300 group ${cartBadgeAnimate ? 'scale-110 shadow-amber-500/60 ring-2 ring-white animate-pulse' : ''
            }`}
        >
          <div className="relative mb-1">
            <ShoppingBag className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-black text-[#FAB116] text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-white shadow-xs">
                {totalItems}
              </span>
            )}
          </div>
          <div className="text-[10px] font-black text-white leading-tight">
            {totalItems} Items
          </div>
          <div className="text-[9px] font-extrabold text-[#FEF3C7] leading-tight mt-0.5">
            ৳{totalPrice.toLocaleString('en-US')}
          </div>
        </aside>
      )}

      {/* ফ্লোটিং কাস্টমার সাপোর্ট বাটনটি এখন интерактив 'হালুম ভাই' AI অ্যাসিস্ট্যান্ট উইজেটে ইন্টিগ্রেটেড */}

      {/* ═════════════════════════════════════════════════════════════════
          ৩. মোবাইলের নিচের প্রিমিয়াম শর্টকাট আইকন বার (Bottom Navigation Bar)
          স্ক্রিনশটের মতো: HOME | MENU | CART | SEARCH | ACCOUNT
          ═════════════════════════════════════════════════════════════════ */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#016831] text-white border-t border-[#014D24] shadow-[0_-4px_20px_rgba(0,0,0,0.18)] px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 items-center justify-between text-center select-none">
          {/* ১. HOME */}
          <Link
            href="/"
            onClick={handleHomeClick}
            className={`flex flex-col items-center justify-center py-1 transition-all active:scale-90 ${pathname === '/' ? 'text-[#FAB116]' : 'text-white/90 hover:text-white'
              }`}
          >
            <Home
              className={`w-5 h-5 ${pathname === '/' ? 'stroke-[2.5] scale-105' : 'stroke-[1.8]'
                }`}
            />
            <span className="text-[10px] font-extrabold tracking-wider uppercase mt-1">
              HOME
            </span>
          </Link>

          {/* ২. MENU */}
          <button
            type="button"
            onClick={handleOpenMobileMenu}
            className="flex flex-col items-center justify-center py-1 text-white/90 hover:text-[#FAB116] active:scale-90 transition-all"
            aria-label="মেনু খুলুন"
          >
            <LayoutGrid className="w-5 h-5 stroke-[1.8]" />
            <span className="text-[10px] font-extrabold tracking-wider uppercase mt-1">
              MENU
            </span>
          </button>

          {/* ৩. CART */}
          <button
            type="button"
            onClick={openCart}
            className="relative flex flex-col items-center justify-center py-1 text-white/90 hover:text-[#FAB116] active:scale-90 transition-all"
            aria-label="কার্ট খুলুন"
          >
            <div className="relative">
              <ShoppingBag
                className={`w-5 h-5 stroke-[1.8] transition-transform ${cartBadgeAnimate ? 'scale-115 text-[#FAB116]' : ''
                  }`}
              />
              {/* স্ক্রিনশটের মতো ব্ল্যাক সার্কেল ব্যাজ (অ্যানিমেশন সহ) */}
              <span
                className={`absolute -top-1.5 -right-2 text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border border-white shadow-xs transition-all duration-300 ${cartBadgeAnimate
                  ? 'scale-125 bg-[#FAB116] text-black ring-2 ring-white animate-bounce'
                  : 'bg-slate-950 text-white'
                  }`}
              >
                {totalItems}
              </span>
            </div>
            <span className="text-[10px] font-extrabold tracking-wider uppercase mt-1">
              CART
            </span>
          </button>

          {/* ৪. SEARCH */}
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="flex flex-col items-center justify-center py-1 text-white/90 hover:text-[#FAB116] active:scale-90 transition-all"
            aria-label="পণ্য সার্চ করুন"
          >
            <Search className="w-5 h-5 stroke-[1.8]" />
            <span className="text-[10px] font-extrabold tracking-wider uppercase mt-1">
              SEARCH
            </span>
          </button>

          {/* ৫. ACCOUNT */}
          <button
            type="button"
            onClick={() => setAccountModalOpen(true)}
            className={`flex flex-col items-center justify-center py-1 transition-all active:scale-90 ${pathname.startsWith('/admin') || pathname === '/login' || pathname === '/track-order'
              ? 'text-[#FAB116]'
              : 'text-white/90 hover:text-white'
              }`}
            aria-label="একাউন্ট"
          >
            <User
              className={`w-5 h-5 ${pathname.startsWith('/admin') || pathname === '/login'
                ? 'stroke-[2.5] scale-105'
                : 'stroke-[1.8]'
                }`}
            />
            <span className="text-[10px] font-extrabold tracking-wider uppercase mt-1">
              ACCOUNT
            </span>
          </button>
        </div>
      </nav>

      {/* ═════════════════════════════════════════════════════════════════
          ৪. কাস্টমার সাপোর্ট / চ্যাট ড্রপডাউন পপআপ (Floating Chat Card)
          ═════════════════════════════════════════════════════════════════ */}
      {mounted && chatModalOpen && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-end justify-end p-4 pointer-events-none">
          {/* Backdrop for closing */}
          <div
            onClick={() => setChatModalOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-2xs pointer-events-auto"
          />

          <div className="relative pointer-events-auto w-full max-w-xs bg-white rounded-2xl shadow-2xl border border-stone-200 p-4 mb-20 animate-slideUp">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#016831] text-[#FAB116] flex items-center justify-center font-bold text-sm">
                  স
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#016831]">সাতক্ষীরা ঘর সাপোর্ট</h4>
                  <p className="text-[10px] text-stone-500">আমরা সার্বক্ষণিক আপনার সেবায় আছি</p>
                </div>
              </div>
              <button
                onClick={() => setChatModalOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {/* WhatsApp direct chat */}
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                  'আসসালামু আলাইকুম, আমি সাতক্ষীরা ঘর থেকে কিছু তথ্য ও পণ্য সম্পর্কে জানতে চাই।'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setChatModalOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[#25D366]/10 text-[#075E54] hover:bg-[#25D366]/20 transition-colors font-bold text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <svg className="w-5 h-5 fill-[#25D366]" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                  <span>WhatsApp-এ মেসেজ দিন</span>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </a>

              {/* Call Hotline */}
              <a
                href={`tel:${helplineDigits}`}
                onClick={() => setChatModalOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[#016831]/10 text-[#016831] hover:bg-[#016831]/20 transition-colors font-bold text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <PhoneCall className="w-4 h-4 text-[#016831]" />
                  <span>হটলাইনে কল করুন: {helpline}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </a>

              {/* Track Order */}
              <Link
                href="/track-order"
                onClick={() => setChatModalOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50 text-[#E08E00] hover:bg-amber-100 transition-colors font-bold text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <Truck className="w-4 h-4 text-[#E08E00]" />
                  <span>অর্ডার ট্র্যাকিং করুন</span>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </Link>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ═════════════════════════════════════════════════════════════════
          ৫. ফুল-স্ক্রিন ইনস্ট্যান্ট সার্চ মোডাল (Instant Mobile Search Modal)
          (SEARCH আইকনে চাপ দিলে কোনো স্ক্রোল ছাড়াই ঝটপট সার্চ করা যায়)
          ═════════════════════════════════════════════════════════════════ */}
      {mounted && searchModalOpen && createPortal(
        <div className="fixed inset-0 z-[10000] flex flex-col bg-white animate-fadeIn" role="dialog" aria-modal="true">
          {/* Search Header Bar */}
          <div className="p-3 bg-[#FAF9F5] border-b border-[#E8E2D5] flex items-center gap-2.5">
            <button
              onClick={() => setSearchModalOpen(false)}
              className="p-2 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors"
              aria-label="সার্চ বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="flex-1 relative">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="সুন্দরবনের মধু, ঘি, তেল খুঁজুন..."
                className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-white border border-[#016831]/30 focus:border-[#016831] focus:ring-2 focus:ring-[#016831]/20 outline-hidden text-xs sm:text-sm font-medium text-stone-800 placeholder-stone-400 shadow-xs"
              />
              <Search className="w-4 h-4 text-[#016831] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            <button
              onClick={handleSearchSubmit}
              className="px-3 py-2 rounded-xl bg-[#016831] hover:bg-[#02833E] text-white text-xs font-bold shadow-xs flex-shrink-0"
            >
              খুঁজুন
            </button>
          </div>

          {/* Search Modal Content Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Popular Searches */}
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-500 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[#FAB116]" />
                <span>জনপ্রিয় সার্চ</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {popularSearches.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setSearchQuery(item);
                    }}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-[#FAF9F5] hover:bg-[#FEF9E7] text-stone-700 hover:text-[#016831] border border-[#E8E2D5] transition-colors"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Search Results */}
            {searchQuery.trim() ? (
              <div>
                <div className="text-xs font-bold text-stone-500 mb-2.5 flex items-center justify-between">
                  <span>ফলাফল ({searchResults.length} টি)</span>
                  <button
                    onClick={handleSearchSubmit}
                    className="text-[#016831] text-[11px] font-bold hover:underline"
                  >
                    সব দেখুন &rarr;
                  </button>
                </div>

                {searchResults.length > 0 ? (
                  <div className="space-y-2">
                    {searchResults.map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center gap-3 p-2 rounded-xl bg-[#FAF9F5] border border-stone-200/70 hover:border-[#016831]/40 transition-all"
                      >
                        <Link
                          href={`/products/${product.slug}`}
                          onClick={() => setSearchModalOpen(false)}
                          className="w-14 h-14 relative rounded-lg overflow-hidden flex-shrink-0 bg-stone-100"
                        >
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            className="object-cover"
                          />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/products/${product.slug || product.id}`}
                            onClick={() => setSearchModalOpen(false)}
                            className="text-xs font-bold text-stone-900 hover:text-[#016831] line-clamp-1"
                          >
                            {product.name}
                          </Link>
                          <div className="text-[10px] text-stone-500 truncate mt-0.5">
                            {product.unit}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs font-black text-[#016831]">
                              ৳{product.price.toLocaleString('bn-BD')}
                            </span>
                            {product.originalPrice && product.originalPrice > product.price && (
                              <span className="text-[10px] text-stone-400 line-through">
                                ৳{product.originalPrice.toLocaleString('bn-BD')}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const pId = product.id || product._id || product.slug;
                            addItem(product, 1, false);
                            setAddedSearchId(pId);
                            setTimeout(() => setAddedSearchId(null), 1800);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg active:scale-95 transition-all text-[11px] font-bold shadow-xs flex items-center gap-1 flex-shrink-0 ${
                            addedSearchId === (product.id || product._id || product.slug)
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#016831] text-white hover:bg-[#02833E]'
                          }`}
                        >
                          {addedSearchId === (product.id || product._id || product.slug) ? (
                            <>
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>যুক্ত ✓</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 text-[#FAB116]" />
                              <span>যোগ করুন</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-stone-400">
                    <Search className="w-8 h-8 mx-auto mb-2 opacity-40 text-stone-500" />
                    <p className="text-xs">দুঃখিত, এই নামে কোনো পণ্য পাওয়া যায়নি।</p>
                  </div>
                )}
              </div>
            ) : (
              /* Quick Category explorer when no query */
              navCategories.length > 0 ? (
                <div className="pt-2">
                  <div className="text-xs font-bold text-stone-500 mb-2">ক্যাটাগরি সমূহ</div>
                  <div className="grid grid-cols-2 gap-2">
                    {navCategories.map((cat) => (
                      <Link
                        key={cat.id || cat.slug}
                        href={`/shop?cat=${cat.slug || cat.id}`}
                        onClick={() => setSearchModalOpen(false)}
                        className="flex items-center gap-2 p-2 rounded-xl bg-[#FAF9F5] border border-stone-200/80 hover:bg-[#FEF9E7] transition-colors"
                      >
                        <span className="text-lg">{cat.icon}</span>
                        <span className="text-xs font-bold text-stone-800 truncate">
                          {cat.name}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ═════════════════════════════════════════════════════════════════
          ৬. একাউন্ট বটম শিট / মোডাল (Mobile Account Sheet)
          ═════════════════════════════════════════════════════════════════ */}
      {mounted && accountModalOpen && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-end justify-center" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <div
            onClick={() => setAccountModalOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-2xs animate-fadeIn"
          />

          {/* Bottom Sheet */}
          <div className="relative w-full max-w-md bg-white rounded-t-3xl shadow-2xl p-5 z-10 animate-slideUp border-t border-[#E8E2D5] space-y-4">
            {/* Sheet Handle */}
            <div className="w-12 h-1.5 rounded-full bg-stone-300 mx-auto -mt-1" />

            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#016831] text-[#FAB116] flex items-center justify-center font-black text-base shadow-sm">
                  {user?.name?.charAt(0) || 'স'}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#016831]">
                    {user ? user.name : 'আমার অ্যাকাউন্ট'}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    {user ? user.phone : 'স্বাগতম সাতক্ষীরা ঘর-এ'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setAccountModalOpen(false)}
                className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Options List */}
            <div className="space-y-2">
              {user ? (
                <>
                  {['admin', 'manager', 'staff'].includes(user.role) && (
                    <Link
                      href="/admin"
                      onClick={() => setAccountModalOpen(false)}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#016831] text-white font-bold text-xs shadow-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#FAB116]" />
                        <span>অ্যাডমিন কন্ট্রোল প্যানেল</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/70" />
                    </Link>
                  )}

                  <Link
                    href="/track-order"
                    onClick={() => setAccountModalOpen(false)}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F5] text-stone-800 hover:bg-[#FEF9E7] transition-colors font-bold text-xs border border-stone-200/80"
                  >
                    <div className="flex items-center gap-2.5">
                      <Truck className="w-4 h-4 text-[#016831]" />
                      <span>আমার অর্ডারসমূহ ট্র্যাক করুন</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setAccountModalOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors font-bold text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <LogOut className="w-4 h-4" />
                      <span>লগআউট করুন</span>
                    </div>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setAccountModalOpen(false)}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#016831] text-white font-bold text-xs shadow-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <User className="w-4 h-4 text-[#FAB116]" />
                      <span>লগইন বা সাইন আপ করুন</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-white/70" />
                  </Link>

                  <Link
                    href="/track-order"
                    onClick={() => setAccountModalOpen(false)}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F5] text-stone-800 hover:bg-[#FEF9E7] transition-colors font-bold text-xs border border-stone-200/80"
                  >
                    <div className="flex items-center gap-2.5">
                      <Truck className="w-4 h-4 text-[#016831]" />
                      <span>অর্ডার ট্র্যাক করুন (লগইন ছাড়াই)</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  </Link>

                  <a
                    href={`tel:${helplineDigits}`}
                    onClick={() => setAccountModalOpen(false)}
                    className="flex items-center justify-between p-3 rounded-xl bg-amber-50 text-[#E08E00] hover:bg-amber-100 transition-colors font-bold text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <PhoneCall className="w-4 h-4 text-[#E08E00]" />
                      <span>কাস্টমার কেয়ার: {helpline}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
