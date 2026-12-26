'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, ShieldCheck } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useSiteContentStore } from '@/store/siteContentStore';
import { getMergedDeliveryConfig, calculateOrderTotals } from '@/lib/deliveryConfig';

export default function CartDrawer() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const { content } = useSiteContentStore();
  const deliverySettings = getMergedDeliveryConfig(content?.settings);
  const {
    isOpen,
    closeCart,
    items,
    updateQuantity,
    removeItem,
    getTotalPrice,
  } = useCartStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll while cart drawer is open to prevent touch events scrolling background
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        closeCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeCart]);

  if (!mounted || pathname?.startsWith('/admin')) return null;

  const totalPrice = getTotalPrice();
  const totals = calculateOrderTotals({
    subtotal: totalPrice,
    items,
    district: 'সাতক্ষীরা',
    city: 'সাতক্ষীরা',
    discount: 0,
    paymentMethod: 'cod',
    settings: content?.settings,
  });

  const progressToFreeShipping = Math.min(
    100,
    (totalPrice / totals.freeDeliveryThreshold) * 100
  );
  const remainingForFreeShipping = totals.remainingForFree;

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          onClick={closeCart}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[99] transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Slide-over Panel */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`fixed inset-y-0 right-0 max-w-full w-full sm:w-[420px] bg-[#FDFBF7] z-[100] shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-[#E8E2D5] flex items-center justify-between bg-[#F7F5F0]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#016831] text-[#F59E0B] rounded-lg">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#016831] text-base">আপনার শপিং ব্যাগ</h3>
              <p className="text-xs text-[#4B5563]">
                {items.length} টি পণ্য কার্টে রয়েছে
              </p>
            </div>
          </div>
          <button
            onClick={closeCart}
            id="close-cart-btn"
            className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#4B5563] hover:text-[#016831] hover:bg-[#E8E2D5] rounded-xl transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Tracker (shown only while Free Delivery offer is ON) */}
        {totals.freeDeliveryEnabled ? (
          <div className="bg-[#F0FDF4] px-5 py-3 border-b border-[#DCFCE7]">
            {remainingForFreeShipping > 0 ? (
              <p className="text-xs text-[#014D24]">
                আর মাত্র <strong className="text-[#B45309]">৳{remainingForFreeShipping}</strong> টাকার পণ্য অর্ডার করলেই পাচ্ছেন <strong className="text-[#016831]">ফ্রি ডেলিভারি!</strong>
              </p>
            ) : (
              <p className="text-xs font-semibold text-[#016831] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
                অভিনন্দন! আপনি পাচ্ছেন ফ্রি হোম ডেলিভারি!
              </p>
            )}
            <div className="w-full bg-[#DCFCE7] h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-[#F59E0B] h-full transition-all duration-300 rounded-full"
                style={{ width: `${progressToFreeShipping}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="bg-[#FDFBF7] px-5 py-2.5 border-b border-[#E8E2D5] text-xs text-slate-700 flex items-center justify-between gap-2">
            <span>
              ডেলিভারি চার্জ
              {totals.totalWeightKg > 0 ? ` (${totals.totalWeightKg} কেজি)` : ''}:
            </span>
            <span className="font-bold text-[#016831]">
              সাতক্ষীরা ৳{totals.insideCharge} • সারাদেশ ৳{totals.outsideCharge}
            </span>
          </div>
        )}

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-5 divide-y divide-[#E8E2D5]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
              <div className="w-20 h-20 rounded-full bg-[#FEF3C7] flex items-center justify-center text-[#D97706]">
                <ShoppingBag className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-base font-bold text-[#016831]">কার্ট সম্পূর্ণ খালি</h4>
                <p className="text-xs text-[#4B5563] mt-1">
                  সাতক্ষীরার খাঁটি মধু বা গাওয়া ঘি যোগ করুন
                </p>
              </div>
              <Link
                href="/shop"
                onClick={closeCart}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#016831] text-white rounded-xl font-bold text-xs hover:bg-[#014D24] transition-colors"
              >
                পণ্য দেখুন <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="py-4 flex gap-4 items-center">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-[#FEF3C7] flex-shrink-0 border border-[#E8E2D5]">
                  <Image
                    src={item.image || 'https://images.unsplash.com/photo-1587049352846-4a222e784d38'}
                    alt={item.name}
                    fill
                    unoptimized={Boolean(item.image?.startsWith('data:') || item.image?.startsWith('blob:') || /\.(svg|jfif|bmp|heic|heif)(\?.*)?$/i.test(item.image))}
                    className="object-cover"
                    sizes="64px"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="text-xs font-bold text-[#016831] hover:text-[#D97706] line-clamp-1 transition-colors"
                  >
                    {item.name}
                  </Link>
                  <p className="text-[11px] text-[#4B5563] mt-0.5">{item.unit}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center border border-[#E8E2D5] bg-white rounded-xl overflow-hidden shadow-2xs">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-10 h-10 min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-[#F7F5F0] active:bg-stone-200 text-[#4B5563] transition-colors cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-3 text-xs font-bold text-[#016831] select-none">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-10 h-10 min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-[#F7F5F0] active:bg-stone-200 text-[#4B5563] transition-colors cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <span className="text-xs font-bold text-[#B45309]">
                      ৳{item.price * item.quantity}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer with Subtotal & Checkout */}
        {items.length > 0 && (
          <div className="p-5 border-t border-[#E8E2D5] bg-[#F7F5F0] space-y-3">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[#4B5563]">
                <span>সাবটোটাল</span>
                <span className="font-semibold text-[#016831]">৳{totalPrice}</span>
              </div>
              <div className="flex justify-between text-xs text-[#4B5563]">
                <span>
                  ডেলিভারি চার্জ
                  {totals.totalWeightKg > 0 ? ` (${totals.totalWeightKg} কেজি)` : ''}
                </span>
                <span>
                  {totals.isFreeDelivery ? (
                    <strong className="text-emerald-800 font-bold">ফ্রি ডেলিভারি</strong>
                  ) : (
                    `৳${totals.insideCharge} (সাতক্ষীরা) / ৳${totals.outsideCharge} (বাইরে)`
                  )}
                </span>
              </div>
              {totals.codCharge > 0 && (
                <div className="flex justify-between text-xs text-amber-800">
                  <span>COD চার্জ ({totals.codFeePercent}% - বিকাশ/নগদে ০৳)</span>
                  <span className="font-semibold">৳{totals.codCharge}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#016831] pt-2 border-t border-[#E8E2D5]">
                <span>সর্বমোট</span>
                <span className="text-[#B45309] text-base">
                  ৳{totals.total}
                </span>
              </div>
            </div>

            <Link
              href="/cart"
              onClick={closeCart}
              className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl text-center text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:scale-[1.01] active:scale-[0.98] transition-all duration-200"
            >
              <span>অর্ডার সম্পন্ন করুন (Checkout)</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </Link>

            <button
              onClick={closeCart}
              className="w-full text-center text-xs text-[#4B5563] hover:text-[#016831] py-1 transition-colors"
            >
              আরো পণ্য বাছাই করুন
            </button>
          </div>
        )}
      </div>
    </>
  );
}
