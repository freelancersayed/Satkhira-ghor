'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import {
  CheckCircle,
  Truck,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Phone,
  MapPin,
  Calendar,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export default function OrderConfirmationPage({ params }) {
  // Unwrap Next.js 15 params promise
  const unwrappedParams = typeof params?.then === 'function' ? use(params) : params;
  const orderNumber = unwrappedParams?.orderNumber || '';

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderNumber) {
      setError('অর্ডার নম্বর পাওয়া যায়নি');
      setLoading(false);
      return;
    }

    const fetchOrder = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`);
        if (!res.ok) {
          throw new Error('অর্ডার তথ্য লোড করা যায়নি');
        }
        const data = await res.json();
        if (data.order) {
          setOrder(data.order);
        } else {
          throw new Error('অর্ডারটি খুঁজে পাওয়া যায়নি');
        }
      } catch (err) {
        setError(err.message || 'অর্ডার তথ্য আনতে সমস্যা হয়েছে');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderNumber]);

  const toBanglaNum = (num) => {
    if (num === undefined || num === null) return '০';
    const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return String(num).replace(/\d/g, (d) => bnDigits[d]);
  };

  if (loading) {
    return (
      <div className="py-20 text-center bg-[#FDFBF7] min-h-[75vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#016831] animate-spin mb-3" />
        <p className="text-xs text-stone-600 font-bold">অর্ডার নিশ্চিতকরণ লোড হচ্ছে...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="py-16 text-center bg-[#FDFBF7] min-h-[75vh] flex flex-col items-center justify-center px-4">
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-black text-stone-800 mb-1">অর্ডার নিশ্চিতকরণ পাওয়া যায়নি</h2>
        <p className="text-xs text-stone-500 mb-5 max-w-sm">
          {error || 'অর্ডার নম্বরটি সঠিক নয় অথবা ডাটাবেজে পাওয়া যায়নি।'}
        </p>
        <div className="flex gap-3">
          <Link
            href="/track-order"
            className="px-5 py-2.5 bg-[#016831] text-white rounded-xl text-xs font-bold hover:bg-emerald-900 transition-colors"
          >
            অর্ডার ট্র্যাক করুন
          </Link>
          <Link
            href="/shop"
            className="px-5 py-2.5 bg-stone-200 text-stone-800 rounded-xl text-xs font-bold hover:bg-stone-300 transition-colors"
          >
            শপে ফিরে যান
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 sm:py-12 bg-[#FDFBF7] min-h-[85vh] flex flex-col justify-center items-center px-3">
      <div className="w-full max-w-lg mx-auto text-center bg-white p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-[#E8E2D5] shadow-sm space-y-4 animate-fadeIn">
        {/* Success Icon */}
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#016831] flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle className="w-9 h-9" />
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#016831]">
            অর্ডার সফলভাবে গৃহীত হয়েছে!
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            সাতক্ষীরা ঘর থেকে কেনাকাটা করার জন্য ধন্যবাদ
          </p>
        </div>

        {/* হালুম ভাইয়ের স্যালুট কার্ড */}
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#FEF3C7] to-[#FDE68A] border border-[#FAB116] flex items-center gap-3 text-left shadow-xs">
          <div className="w-11 h-11 rounded-full bg-white border border-[#016831] flex-shrink-0 flex items-center justify-center shadow-xs text-xl">
            🐯
          </div>
          <div>
            <div className="flex items-center gap-1 text-[11px] font-black text-[#016831]">
              <span>হালুম ভাইয়ের শুভেচ্ছা</span>
              <span>🫡</span>
            </div>
            <p className="text-xs font-bold text-stone-800 leading-snug mt-0.5">
              "শাবাশ! আপনার অর্ডারটি নিশ্চিত করা হয়েছে। খাঁটি পণ্য খুব দ্রুতই পৌঁছে যাবে আপনার ঠিকানায়।"
            </p>
          </div>
        </div>

        {/* Tracking ID Pill */}
        <div className="inline-block bg-[#FEF3C7] px-4 py-1.5 rounded-full text-xs font-bold text-[#016831] border border-[#FCD34D]">
          অর্ডার ট্র্যাকিং আইডি: <strong className="font-mono">#{order.orderNumber}</strong>
        </div>

        {/* Order Details Brief Box */}
        <div className="bg-[#FAF8F5] p-4 rounded-xl text-xs text-stone-700 text-left space-y-2 border border-[#E8E2D5]">
          <div className="flex justify-between">
            <span className="text-stone-500">গ্রাহকের নাম:</span>
            <strong className="text-stone-800">{order.customer?.name}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">মোবাইল নম্বর:</span>
            <strong className="text-stone-800">{order.customer?.phone}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">ডেলিভারি ঠিকানা:</span>
            <span className="text-right text-stone-800 line-clamp-2 max-w-[220px]">
              {order.customer?.address}
              {order.customer?.upazila ? `, ${order.customer.upazila}` : ''}
              {order.customer?.district ? `, ${order.customer.district}` : ''}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">পেমেন্ট মাধ্যম:</span>
            <span className="font-bold text-[#016831]">
              {order.paymentMethod === 'cod'
                ? 'ক্যাশ অন ডেলিভারি (পণ্য পেয়ে টাকা)'
                : order.paymentMethod === 'bkash'
                  ? 'বিকাশ অনলাইন পেমেন্ট'
                  : 'নগদ অনলাইন পেমেন্ট'}
            </span>
          </div>

          {order.paymentDetails?.transactionId && (
            <div className="flex justify-between items-center bg-amber-50 p-2 rounded-lg border border-amber-200">
              <span className="text-amber-800 font-medium">ট্রানজেকশন আইডি (TrxID):</span>
              <span className="font-mono font-black text-amber-950">
                {order.paymentDetails.transactionId}
              </span>
            </div>
          )}

          {/* Items Summary */}
          {Array.isArray(order.items) && order.items.length > 0 && (
            <div className="pt-2 border-t border-[#E8E2D5] space-y-1">
              <span className="text-[11px] font-bold text-stone-500">অর্ডারের পণ্যসমূহ:</span>
              {order.items.map((it, idx) => (
                <div key={idx} className="flex justify-between text-[11px] text-stone-600">
                  <span>{it.name} × {it.quantity}</span>
                  <span className="font-semibold">৳{it.price * it.quantity}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-[#E8E2D5] text-xs">
            <span className="text-stone-500">
              ডেলিভারি চার্জ
              {Number(order.totalWeightKg || 0) > 0 ? ` (${order.totalWeightKg} কেজি)` : ''}:
            </span>
            <span className="font-bold text-stone-700">
              {order.deliveryFee === 0 ? 'ফ্রি ডেলিভারি' : `৳${order.deliveryFee}`}
            </span>
          </div>

          {Number(order.codCharge || 0) > 0 && (
            <div className="flex justify-between text-xs text-amber-800">
              <span>COD চার্জ (১%):</span>
              <span className="font-bold">৳{toBanglaNum(order.codCharge)}</span>
            </div>
          )}

          <div className="flex justify-between pt-1.5 border-t border-[#E8E2D5] font-black text-sm text-[#016831]">
            <span>সর্বমোট প্রদেয়:</span>
            <span className="text-[#B45309] text-base">৳{toBanglaNum(order.totalAmount)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
          <Link
            href={`/track-order?orderId=${order.orderNumber}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <Truck className="w-4 h-4" />
            <span>লাইভ ট্র্যাক করুন</span>
          </Link>
          <Link
            href="/shop"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-4 bg-[#016831] hover:bg-[#014D24] text-white rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>আরো কেনাকাটা করুন</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
