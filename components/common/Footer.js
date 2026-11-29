'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, Truck, Sparkles, MapPin, Phone, Mail, Award } from 'lucide-react';
import { useSiteContentStore } from '@/store/siteContentStore';

const cleanTelNumber = (num) => {
  if (!num) return '+8801320761176';
  const bnToEn = num.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  const digits = bnToEn.replace(/[^\d+]/g, '');
  return digits.startsWith('+') ? digits : `+88${digits.replace(/^88/, '')}`;
};

export default function Footer() {
  const pathname = usePathname();
  const { content } = useSiteContentStore();
  const brandLogo = content?.brand?.logo || '/uploads/upload_1795353755877_oioatm.png';
  const brandName = content?.brand?.name || 'সাতক্ষীরা ঘর';

  // Hide footer on checkout, cart, and admin pages
  if (pathname === '/cart' || pathname === '/checkout' || pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="bg-[#014D24] text-[#FDFBF7] pt-12 sm:pt-16 pb-24 md:pb-12 border-t border-[#016831]">
      {/* Organic Value Proposition Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 border-b border-[#016831]/80">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex items-start gap-3.5">
            <div className="p-3 bg-[#016831] text-[#F59E0B] rounded-2xl shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">১০০% প্রাকৃতিক ও খাঁটি</h4>
              <p className="text-xs text-white mt-1">
                কোনো কেমিক্যাল, প্রিজারভেটিভ বা ভেজাল নেই। ল্যাব টেস্টে পরীক্ষিত।
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-3 bg-[#016831] text-[#F59E0B] rounded-2xl shadow-sm">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">সরাসরি সুন্দরবনের উৎস</h4>
              <p className="text-xs text-[#FDFBF7]/70 mt-1">
                শ্যামনগর ও সাতক্ষীরার বিশ্বস্ত মৌয়াল ও খামারিদের থেকে সরাসরি সংগৃহীত।
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-3 bg-[#016831] text-[#F59E0B] rounded-2xl shadow-sm">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">ক্যাশ অন ডেলিভারি</h4>
              <p className="text-xs text-[#FDFBF7]/70 mt-1">
                পণ্য হাতে পেয়ে মূল্য পরিশোধের সুবিধা। ঢাকা ও সারাদেশে দ্রুত ডেলিভারি।
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-3 bg-[#016831] text-[#F59E0B] rounded-2xl shadow-sm">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">রিটার্ন ও মান নিশ্চয়তা</h4>
              <p className="text-xs text-[#FDFBF7]/70 mt-1">
                পণ্য অপছন্দ হলে কিংবা মানের সামান্য ত্রুটি পেলে শতভাগ মানিব্যাক গ্যারান্টি।
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white border border-emerald-500/30 flex items-center justify-center shadow-md overflow-hidden relative flex-shrink-0">
                <Image
                  src={brandLogo}
                  alt={brandName}
                  fill
                  className="object-contain p-1"
                />
              </div>
              <span className="text-2xl font-bold tracking-tight text-white flex items-center gap-1.5">
                সাতক্ষীরা <span className="text-[#FAB116]">ঘর</span>
              </span>
            </div>
            <p className="text-xs text-[#FDFBF7]/80 leading-relaxed max-w-sm">
              ‘সাতক্ষীরা ঘর’ সুন্দরবন উপকূলের সমৃদ্ধ প্রকৃতি, খাঁটি মৌচাকের মধু, দেশি গাওয়া ঘি এবং সাতক্ষীরার ঐতিহ্যবাহী মিষ্টান্ন ও অর্গানিক পণ্যের বিশ্বস্ত প্রতিষ্ঠান। আমাদের লক্ষ্য প্রতিটি ঘরে পৌঁছে দেওয়া রাসায়নিকমুক্ত খাঁটি খাবার।
            </p>
            <div className="pt-2 text-xs text-[#F59E0B] font-semibold">
              🌿 প্রকৃতি থেকে সোজা আপনার ঘরে
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h5 className="font-bold text-white text-sm uppercase tracking-wider">
              প্রয়োজনীয় লিংক
            </h5>
            <ul className="space-y-2 text-xs text-[#FDFBF7]/80">
              <li>
                <Link href="/" className="hover:text-white transition-colors">হোম পেজ</Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-white transition-colors">সকল পণ্য তালিকা</Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-white transition-colors">পার্সেল লাইভ ট্র্যাকিং</Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-white transition-colors">রিটার্ন ও রিফান্ড নীতি</Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">ব্যবহারের শর্তাবলি</Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">গোপনীয়তা নীতি</Link>
              </li>
            </ul>
          </div>

          {/* Product Categories */}
          <div className="space-y-3">
            <h5 className="font-bold text-white text-sm uppercase tracking-wider">
              জনপ্রিয় ক্যাটাগরি
            </h5>
            <ul className="space-y-2 text-xs text-[#FDFBF7]/80">
              <li>
                <Link href="/shop?cat=honey" className="hover:text-white transition-colors">সুন্দরবনের খাঁটি মধু</Link>
              </li>
              <li>
                <Link href="/shop?cat=ghee" className="hover:text-white transition-colors">বিলোনা খাঁটি গাওয়া ঘি</Link>
              </li>
              <li>
                <Link href="/shop?cat=oil" className="hover:text-white transition-colors">ঘানি ভাঙা সরিষার তেল</Link>
              </li>
              <li>
                {/* <Link href="/shop?cat=sweets" className="hover:text-white transition-colors">সাতক্ষীরার ক্ষীর সন্দেশ</Link> */}
              </li>
              <li>
                <Link href="/shop?cat=spices" className="hover:text-white transition-colors">প্রাকৃতিক মশলা ও বীজ</Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h5 className="font-bold text-white text-sm uppercase tracking-wider">
              যোগাযোগ
            </h5>
            <ul className="space-y-2.5 text-xs text-[#FDFBF7]/80">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#F59E0B] flex-shrink-0 mt-0.5" />
                <span>{content?.settings?.storeAddress || 'শ্যামনগর রোড, সাতক্ষীরা সদর'}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#F59E0B] flex-shrink-0" />
                <a
                  href={`tel:${cleanTelNumber(content?.settings?.helpline || '01320-761176')}`}
                  className="hover:text-white transition-colors"
                >
                  {content?.settings?.helpline || '01320-761176'}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#F59E0B] flex-shrink-0" />
                <a
                  href={`mailto:${content?.settings?.email || 'satkhiraghor@gmail.com'}`}
                  className="hover:text-white transition-colors"
                >
                  {content?.settings?.email || 'satkhiraghor@gmail.com'}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-[#016831] text-center text-xs text-[#FDFBF7]/60">
        <p>© {new Date().getFullYear()} সাতক্ষীরা ঘর (Satkhira Ghor). সর্বস্বত্ব সংরক্ষিত। Organic & Pure Agro Platform.</p>
      </div>
    </footer>
  );
}
