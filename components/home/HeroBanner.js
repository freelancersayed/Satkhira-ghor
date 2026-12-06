'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ChevronLeft,
  ChevronRight,
  Truck,
  Leaf,
  RotateCcw,
  Award,
} from 'lucide-react';
import { useSiteContentStore } from '@/store/siteContentStore';
import HeroBannerEditModal from '@/components/home/HeroBannerEditModal';

const SLIDE_INTERVAL_MS = 4500;

const isUnoptimizedSrc = (src) => {
  if (!src || typeof src !== 'string') return false;
  return (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    /\.(svg|jfif|bmp|heic|heif)(\?.*)?$/i.test(src)
  );
};

export default function HeroBanner({ initialHero = null }) {
  const { content, loaded, fetchContent } = useSiteContentStore();
  const hero = (loaded && content?.hero) ? content.hero : (initialHero || content?.hero || {});

  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedSlides, setFailedSlides] = useState({});
  const [sideFailed, setSideFailed] = useState(false);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  // Extract and normalize slides dynamically from database (pure dynamic, zero static fallback)
  const slides = useMemo(() => {
    const rawHero = (loaded && content?.hero) ? content.hero : (initialHero || content?.hero || {});
    if (Array.isArray(rawHero.slides) && rawHero.slides.length > 0) {
      const dbSlides = rawHero.slides
        .map((item) => {
          if (typeof item === 'string' && item.trim()) {
            return { url: item.trim(), link: '/shop', label: 'ব্যানার' };
          }
          if (item && typeof item === 'object' && item.url) {
            return {
              url: item.url,
              link: item.link || '/shop',
              label: item.label || 'ব্যানার',
            };
          }
          return null;
        })
        .filter(Boolean);

      if (dbSlides.length > 0) {
        return dbSlides;
      }
    }
    return [];
  }, [content?.hero, initialHero, loaded]);

  // 2nd side banner (small banner next to main slider - Polli Bazar style, pure dynamic)
  const sideBanner = useMemo(() => {
    const rawHero = (loaded && content?.hero) ? content.hero : (initialHero || content?.hero || {});
    if (rawHero.sideBanner && typeof rawHero.sideBanner === 'object' && rawHero.sideBanner.url) {
      return {
        url: rawHero.sideBanner.url,
        link: rawHero.sideBanner.link || '/products/sundarban-raw-honey',
        label: rawHero.sideBanner.label || 'স্পেশাল অফার',
        showOnMobile: rawHero.sideBanner.showOnMobile !== false,
      };
    }
    if (typeof rawHero.sideBanner === 'string' && rawHero.sideBanner.trim()) {
      return {
        url: rawHero.sideBanner.trim(),
        link: '/products/sundarban-raw-honey',
        label: 'স্পেশাল অফার',
        showOnMobile: true,
      };
    }
    return null;
  }, [content?.hero, initialHero, loaded]);

  // Auto slide timer
  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [slides.length, isPaused]);

  // Wrap around index safely
  useEffect(() => {
    if (slides.length === 0) {
      setCurrentIdx(0);
    } else if (currentIdx >= slides.length) {
      setCurrentIdx(0);
    }
  }, [slides.length, currentIdx]);

  const handlePrev = useCallback(() => {
    if (slides.length <= 1) return;
    setCurrentIdx((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  }, [slides.length]);

  const handleNext = useCallback(() => {
    if (slides.length <= 1) return;
    setCurrentIdx((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  // Touch Swipe Handlers for mobile
  const handleTouchStart = (e) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    setIsPaused(false);
    touchEndX.current = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  // Skeleton Loader while dynamic banner data is loading
  if (!loaded && slides.length === 0 && !initialHero) {
    return (
      <section className="py-2.5 sm:py-4 bg-[#FCFBF7]">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 lg:gap-5 items-stretch">
            <div className="lg:col-span-8 xl:col-span-8 relative overflow-hidden rounded-2xl sm:rounded-3xl bg-[#FAF8F5] border border-[#E8E2D5] h-[200px] xs:h-[240px] sm:h-[320px] md:h-[380px] lg:h-[440px] xl:h-[480px] animate-pulse">
              <div className="w-full h-full bg-linear-to-r from-[#FAF8F5] via-amber-50/50 to-[#FAF8F5]" />
            </div>
            <div className="hidden lg:block lg:col-span-4 xl:col-span-4 rounded-2xl sm:rounded-3xl bg-[#FAF8F5] border border-[#E8E2D5] lg:h-[440px] xl:h-[480px] animate-pulse">
              <div className="w-full h-full bg-linear-to-r from-[#FAF8F5] via-emerald-50/30 to-[#FAF8F5]" />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 mt-3 sm:mt-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 sm:h-16 rounded-xl bg-white border border-[#E8E2D5] animate-pulse" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-2.5 sm:py-4 bg-[#FCFBF7]">
      {/* ── Max Width 1600px (Container Width) ── */}
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8">

        {/* ── Dual Banner Layout (Polli Bazar Style: 1st Large + 2nd Small) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 lg:gap-5 items-stretch">

          {/* ═════════════════════════════════════════════════════════════════
              ১ম ব্যানার (বড় স্লাইডার - ~৭২% / Col Span 8/9)
              ═════════════════════════════════════════════════════════════════ */}
          <div
            className="lg:col-span-8 xl:col-span-8 relative overflow-hidden rounded-2xl sm:rounded-3xl bg-[#FAF8F5] border border-[#E8E2D5] shadow-xs group h-[200px] xs:h-[240px] sm:h-[320px] md:h-[380px] lg:h-[440px] xl:h-[480px]"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Slides (Pure Dynamic Graphics, Zero Static Fallback) */}
            {slides.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-linear-to-br from-[#016831]/5 via-[#FAF8F5] to-[#FEF3C7]/30">
                <div className="w-12 h-12 rounded-2xl bg-[#016831]/10 text-[#016831] flex items-center justify-center mb-2">
                  <Leaf className="w-6 h-6" />
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-[#016831] mb-1">সাতক্ষীরা ঘর</h2>
                <p className="text-xs sm:text-sm text-[#5B6B64] max-w-sm">
                  সুন্দরবন ও সাতক্ষীরার ১০০% খাঁটি ও প্রাকৃতিক খাদ্য সম্ভার
                </p>
              </div>
            ) : (
              slides.map((slide, i) => {
                const isActive = i === currentIdx;
                const slideContent = (
                  <div
                    className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                      isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                    }`}
                  >
                    <Image
                      src={failedSlides[i] ? '/uploads/upload_1795353755877_oioatm.png' : slide.url}
                      alt={slide.label || `সাতক্ষীরা ঘর প্রধান ব্যানার ${i + 1}`}
                      fill
                      priority={i === 0}
                      fetchPriority={i === 0 ? 'high' : 'auto'}
                      unoptimized={isUnoptimizedSrc(slide.url) || Boolean(failedSlides[i])}
                      onError={() => setFailedSlides((prev) => ({ ...prev, [i]: true }))}
                      className="object-cover object-center w-full h-full select-none"
                      sizes="(max-width: 1024px) 100vw, 72vw"
                      quality={85}
                    />
                  </div>
                );

                return slide.link ? (
                  <Link
                    key={`${slide.url}-${i}`}
                    href={slide.link}
                    aria-label={slide.label || `ব্যানার লিংক ${i + 1}`}
                    className="block w-full h-full"
                  >
                    {slideContent}
                  </Link>
                ) : (
                  <div key={`${slide.url}-${i}`}>{slideContent}</div>
                );
              })
            )}

            {/* Navigation Arrows (min 44x44px touch targets) */}
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handlePrev();
                  }}
                  aria-label="Previous Banner"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white/95 hover:bg-white text-[#016831] hover:text-[#D97706] shadow-md border border-[#E8E2D5] flex items-center justify-center transition-all duration-200 opacity-90 sm:opacity-0 group-hover:opacity-100 active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleNext();
                  }}
                  aria-label="Next Banner"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white/95 hover:bg-white text-[#016831] hover:text-[#D97706] shadow-md border border-[#E8E2D5] flex items-center justify-center transition-all duration-200 opacity-90 sm:opacity-0 group-hover:opacity-100 active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </>
            )}

            {/* Bottom-Left Dot Indicators (Apple HIG min 44x44px tap targets with 8px inner dot) */}
            {slides.length > 1 && (
              <div className="absolute bottom-2 left-3 sm:bottom-3 sm:left-6 z-20 flex items-center bg-black/40 backdrop-blur-xs px-1.5 py-0.5 rounded-full border border-white/20">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setCurrentIdx(i);
                    }}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer p-0"
                    aria-label={`স্লাইড ${i + 1}`}
                  >
                    <span
                      className={`h-2 rounded-full transition-all duration-300 block pointer-events-none ${
                        i === currentIdx ? 'w-6 bg-[#FAB116]' : 'w-2 bg-white/60 hover:bg-white'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              ২য় ব্যানার (ছোট সাইড ব্যানার - Polli Bazar স্টাইল)
              ═════════════════════════════════════════════════════════════════ */}
          <div
            className={`relative group/side overflow-hidden rounded-2xl sm:rounded-3xl bg-[#FAF8F5] border border-[#E8E2D5] shadow-xs hover:shadow-md transition-shadow ${
              sideBanner && sideBanner.showOnMobile !== false
                ? 'block h-[170px] xs:h-[210px] sm:h-[260px] md:h-[300px]'
                : 'hidden'
            } lg:block lg:col-span-4 xl:col-span-4 lg:h-[440px] xl:h-[480px]`}
          >
            {sideBanner?.url ? (
              <Link
                href={sideBanner.link || '/shop?cat=combos'}
                aria-label={sideBanner.label || 'সাইড ব্যানার'}
                className="block w-full h-full relative"
              >
                <Image
                  src={sideFailed ? '/uploads/upload_1795353755877_oioatm.png' : sideBanner.url}
                  alt={sideBanner.label || 'সাতক্ষীরা ঘর স্পেশাল অফার'}
                  fill
                  priority
                  fetchPriority="high"
                  unoptimized={isUnoptimizedSrc(sideBanner.url) || sideFailed}
                  onError={() => setSideFailed(true)}
                  className="object-cover object-center w-full h-full select-none transition-transform duration-500 group-hover/side:scale-105"
                  sizes="(max-width: 1024px) 100vw, 28vw"
                  quality={85}
                />
              </Link>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-linear-to-b from-[#FEF3C7]/20 to-white">
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center mb-2">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-[#016831]">স্পেশাল কম্বো অফার</h3>
                <p className="text-[11px] text-[#8E9C96] mt-1">খাঁটি খাদ্য পণ্যের সেরা প্যাকেজ</p>
              </div>
            )}
          </div>

        </div>

        {/* ── 4-Pillar Trust Feature Strip (Polli Bazar Style) ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 mt-3 sm:mt-4">
          <div className="bg-white p-2.5 sm:p-3.5 rounded-xl border border-[#E8E2D5] shadow-xs flex items-center gap-2.5 sm:gap-3 hover:border-[#016831]/40 transition-colors">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#016831]/10 flex items-center justify-center text-[#016831] flex-shrink-0">
              <Truck className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-[#016831]">ক্যাশ অন ডেলিভারি</h4>
              <p className="text-[10px] sm:text-xs text-[#8E9C96]">সারাদেশে দ্রুত হোম ডেলিভারি</p>
            </div>
          </div>

          <div className="bg-white p-2.5 sm:p-3.5 rounded-xl border border-[#E8E2D5] shadow-xs flex items-center gap-2.5 sm:gap-3 hover:border-[#016831]/40 transition-colors">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-700 flex-shrink-0">
              <Leaf className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-[#016831]">১০০% অর্গানিক</h4>
              <p className="text-[10px] sm:text-xs text-[#8E9C96]">প্রকৃতি থেকে সরাসরি খাঁটি</p>
            </div>
          </div>

          <div className="bg-white p-2.5 sm:p-3.5 rounded-xl border border-[#E8E2D5] shadow-xs flex items-center gap-2.5 sm:gap-3 hover:border-[#016831]/40 transition-colors">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-amber-50 flex items-center justify-center text-[#D97706] flex-shrink-0">
              <Award className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-[#016831]">প্রিমিয়াম কোয়ালিটি</h4>
              <p className="text-[10px] sm:text-xs text-[#8E9C96]">গুণগত মানের শতভাগ নিশ্চয়তা</p>
            </div>
          </div>

          <div className="bg-white p-2.5 sm:p-3.5 rounded-xl border border-[#E8E2D5] shadow-xs flex items-center gap-2.5 sm:gap-3 hover:border-[#016831]/40 transition-colors">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 flex-shrink-0">
              <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-[#016831]">হ্যাপি রিটার্ন গ্যারান্টি</h4>
              <p className="text-[10px] sm:text-xs text-[#8E9C96]">সহজ পরিবর্তন ও রিফান্ড সুবিধা</p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
