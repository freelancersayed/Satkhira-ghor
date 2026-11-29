import Link from 'next/link';
import { Phone, MessageCircle, Mail, MapPin, Clock, Send, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getPageContent } from '@/lib/getPagesContent';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getPageContent('contact');
  return {
    title: page?.title ? `${page.title} | সাতক্ষীরা ঘর` : 'যোগাযোগ ও সাপোর্ট (Contact) | সাতক্ষীরা ঘর',
    description: page?.subtitle || 'সাতক্ষীরা ঘরের অফিসিয়াল কাস্টমার সাপোর্ট ও যোগাযোগ পেজ। হেল্পলাইন: 01320-761176',
  };
}

export default async function ContactPage() {
  const page = await getPageContent('contact');

  return (
    <div className="min-h-screen bg-[#FCFBF7] py-8 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#78716C]">
          <Link href="/" className="hover:text-[#016831]">হোম</Link>
          <span>/</span>
          <span className="text-[#016831] font-bold">যোগাযোগ</span>
        </div>

        {/* Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E2D5] shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#016831]/10 text-[#016831] flex items-center justify-center mb-4">
            <Phone className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#016831] mb-2">
            {page?.title || 'যোগাযোগ ও কাস্টমার কেয়ার (Contact & Support)'}
          </h1>
          <p className="text-xs sm:text-sm text-[#5B6B64] leading-relaxed">
            {page?.subtitle || 'যেকোনো জিজ্ঞাসা, বাল্ক অর্ডার কিংবা পরামর্শের জন্য আমাদের সাথে যেকোনো চ্যানেলে যোগাযোগ করতে পারেন।'}
          </p>
        </div>

        {/* Contact Channels Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {/* Helpline Call */}
          <div className="bg-white p-5 rounded-2xl border border-[#E8E2D5] shadow-xs flex flex-col justify-between space-y-3">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#016831] flex items-center justify-center mb-2">
                <Phone className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm text-stone-900">সরাসরি কল</h3>
              <p className="text-[11px] text-stone-500 mt-0.5">সকাল ৯:০০ - রাত ১০:০০ (প্রতিদিন)</p>
            </div>
            <a
              href="tel:+8801320761176"
              className="w-full py-2 px-3 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>01320-761176</span>
            </a>
          </div>

          {/* WhatsApp Direct */}
          <div className="bg-white p-5 rounded-2xl border border-[#E8E2D5] shadow-xs flex flex-col justify-between space-y-3">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
                <MessageCircle className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm text-stone-900">হোয়াটসঅ্যাপ চ্যাট</h3>
              <p className="text-[11px] text-stone-500 mt-0.5">তাৎক্ষণিক মেসেজ ও সাপোর্ট</p>
            </div>
            <a
              href="https://wa.me/8801320761176"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp চ্যাট করুন</span>
            </a>
          </div>

          {/* Email Support */}
          <div className="bg-white p-5 rounded-2xl border border-[#E8E2D5] shadow-xs flex flex-col justify-between space-y-3 sm:col-span-2 md:col-span-1">
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm text-stone-900">ইমেইল যোগাযোগ</h3>
              <p className="text-[11px] text-stone-500 mt-0.5">কর্পোরেট ও পাইকারি তথ্য</p>
            </div>
            <a
              href="mailto:satkhiraghor@gmail.com"
              className="w-full py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-all truncate"
            >
              <Mail className="w-3.5 h-3.5 text-stone-500" />
              <span>satkhiraghor@gmail.com</span>
            </a>
          </div>
        </div>

        {/* Address Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E2D5] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0 mt-0.5">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-stone-900">প্রধান কার্যালয় ও সংগ্রহের ঠিকানা</h3>
              <p className="text-xs text-stone-600 mt-0.5">শ্যামনগর রোড, সাতক্ষীরা সদর, খুলনা বিভাগ, বাংলাদেশ</p>
            </div>
          </div>
          <Link
            href="/shop"
            className="px-5 py-2.5 rounded-xl bg-[#016831] text-white text-xs font-bold hover:bg-[#014D24] transition-all whitespace-nowrap self-stretch sm:self-auto text-center"
          >
            পণ্য অর্ডার করুন
          </Link>
        </div>

        {/* Dynamic Sections from Admin */}
        {page?.sections && page.sections.length > 0 && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E2D5] shadow-xs space-y-4">
            <h3 className="text-base font-black text-stone-900 border-b border-stone-100 pb-2">
              অতিরিক্ত তথ্য ও নির্দেশিকা
            </h3>
            <div className="space-y-4">
              {page.sections.map((sec, idx) => (
                <div key={sec.id || idx} className="space-y-1">
                  <h4 className="text-sm font-bold text-[#016831] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#FAB116]" />
                    <span>{sec.title}</span>
                  </h4>
                  <p className="text-xs text-stone-600 whitespace-pre-line leading-relaxed pl-5.5">
                    {sec.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
