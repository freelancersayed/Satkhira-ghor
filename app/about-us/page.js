import Image from 'next/image';
import Link from 'next/link';
import { ShieldCheck, Heart, Sparkles, MapPin, Phone, Mail, Award, CheckCircle } from 'lucide-react';
import { getPageContent } from '@/lib/getPagesContent';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getPageContent('about');
  return {
    title: page?.title ? `${page.title} | সাতক্ষীরা ঘর` : 'আমাদের গল্প | সাতক্ষীরা ঘর - সুন্দরবনের খাঁটি খাদ্য সম্ভার',
    description: page?.subtitle || 'সাতক্ষীরা ঘর-এর উৎপত্তি, সুন্দরবনের ঐতিহ্যবাহী মৌয়াল ও খামারিদের খাঁটি পণ্য সরাসরি আপনার খাবার টেবিলে পৌঁছে দেওয়ার আমাদের অঙ্গীকার।',
  };
}

export default async function AboutUsPage() {
  const page = await getPageContent('about');

  return (
    <div className="py-12 sm:py-20 bg-[#FDFBF7]">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 space-y-16">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FEF3C7] text-amber-900 text-xs font-bold border border-amber-200">
            <Sparkles className="w-4 h-4 text-[#F59E0B]" />
            আমাদের আত্মপ্রকাশ ও অঙ্গীকার
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-[#016831] tracking-tight">
            {page?.title || 'প্রকৃতির খাঁটি স্বাদ ঘরে ঘরে পৌঁছে দেওয়ার গল্প'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {page?.subtitle || '‘সাতক্ষীরা ঘর’ সুন্দরবনের কোল ঘেঁষে গড়ে ওঠা একটি বিশ্বস্ত অর্গানিক কৃষি ও খাদ্য প্ল্যাটফর্ম। যেখানে ভেজালমুক্ত বিশুদ্ধতাই আমাদের একমাত্র পরিচয়।'}
          </p>
        </div>

        {/* Story Section with Visual Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-[4/3] rounded-3xl overflow-hidden shadow-xl border-4 border-white">
              <Image
                src="https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&q=80&w=800"
                alt="Sundarbans Mouyal Honey Harvesting"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <div className="absolute -bottom-6 -right-6 bg-[#016831] text-white p-6 rounded-3xl shadow-xl max-w-xs hidden sm:block border-2 border-[#F59E0B]">
              <span className="text-2xl font-black text-[#F59E0B]">২০০+</span>
              <p className="text-xs text-[#FEF3C7] mt-1 font-medium">
                সুন্দরবনের স্থানীয় মৌয়াল ও সাতক্ষীরার দেশি গাভী খামারি আমাদের সাথে যুক্ত।
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-widest">
              আমাদের সূচনা
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#016831]">
              কেন গড়ে তুললাম ‘সাতক্ষীরা ঘর’?
            </h2>
            {page?.sections && page.sections.length > 0 ? (
              page.sections.map((sec, idx) => (
                <div key={sec.id || idx} className="space-y-1.5">
                  <h3 className="font-bold text-sm text-[#016831]">{sec.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {sec.content}
                  </p>
                </div>
              ))
            ) : (
              <>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  আজকের দিনে বাজারে ভেজালহীন খাঁটি খাবার খুঁজে পাওয়া এক বড় চ্যালেঞ্জ। সুন্দরবনের প্রাকৃতিক খাঁটি মধু কিংবা মা-দাদিদের আমলের বিলোনা পদ্ধতিতে তৈরি গাওয়া ঘির যে অপার্থিব সুবাস ও পুষ্টিগুণ, তা শহুরে জীবনে প্রায় হারিয়ে যেতে বসেছিল।
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  সাতক্ষীরার সন্তান হিসেবে আমরা সিদ্ধান্ত নিই—উপকূলবর্তী শ্যামনগর, আশাশুনি ও কলারোয়ার ঐতিহ্যবাহী বিশুদ্ধ খাদ্যপণ্য সরাসরি কোনো মধ্যস্বত্বভোগী ছাড়া ভোক্তার দোরগোড়ায় পৌঁছে দেব। এভাবে একদিকে যেমন ভোক্তা পাচ্ছেন শতভাগ খাঁটি পণ্য, অন্যদিকে সুন্দরবনের মৌয়াল ও খামারিরা পাচ্ছেন তাদের ঘামের ন্যায্য পারিশ্রমিক।
                </p>
              </>
            )}
          </div>
        </div>

        {/* Pillars of Trust */}
        <div className="space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <h3 className="text-2xl font-black text-[#016831]">আমাদের ৪টি মূল স্তম্ভ</h3>
            <p className="text-xs text-slate-500 mt-1">যার ওপর দাঁড়িয়ে সাতক্ষীরা ঘরের প্রতিটি পদক্ষেপ</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-[#FDFBF7] p-6 rounded-2xl border border-[#E8E2D5] shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-emerald-100/60 text-[#016831] flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm text-[#016831]">১. শূন্য ভেজাল নিশ্চয়তা</h4>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                কোনো আর্টিফিসিয়াল ফ্লেভার, কেমিক্যাল বা প্রিজারভেটিভ ছাড়া সরাসরি প্রকৃতি থেকে আহরিত।
              </p>
            </div>

            <div className="bg-[#FDFBF7] p-6 rounded-2xl border border-[#E8E2D5] shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-amber-100/60 text-amber-700 flex items-center justify-center mb-4">
                <Heart className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm text-[#016831]">২. মৌয়ালদের ক্ষমতায়ন</h4>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                সুন্দরবনের ঐতিহ্যবাহী মৌয়ালদের ন্যায্য মজুরি দিয়ে উপকূলীয় অর্থনীতিতে ভূমিকা রাখা।
              </p>
            </div>

            <div className="bg-[#FDFBF7] p-6 rounded-2xl border border-[#E8E2D5] shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-emerald-100/60 text-[#016831] flex items-center justify-center mb-4">
                <Award className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm text-[#016831]">৩. ঐতিহ্যবাহী পদ্ধতি</h4>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                বিলোনা দই মন্থন করে ঘি এবং কাঠের ঘানিতে ধীর গতিতে সরিষার তেল তৈরির খাঁটি ঐতিহ্য।
              </p>
            </div>

            <div className="bg-[#FDFBF7] p-6 rounded-2xl border border-[#E8E2D5] shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-emerald-100/60 text-[#016831] flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm text-[#016831]">৪. প্রিমিয়াম সেবা</h4>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                প্যাকেজিং থেকে শুরু করে ডেলিভারি—গ্রাহকের পূর্ণ সন্তুষ্টিই আমাদের চূড়ান্ত লক্ষ্য।
              </p>
            </div>
          </div>
        </div>

        {/* Contact & Location Card */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#E8E2D5] shadow-xs grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left">
          <div className="flex flex-col items-center md:items-start gap-2">
            <div className="p-3 bg-[#FDFBF7] text-[#016831] rounded-2xl border border-[#E8E2D5]">
              <MapPin className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[#016831]">প্রধান কার্যালয় ও সংগ্রহ কেন্দ্র</h4>
            <p className="text-xs text-slate-600">
              শ্যামনগর রোড, সাতক্ষীরা সদর
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start gap-2">
            <div className="p-3 bg-[#FEF3C7] text-[#D97706] rounded-2xl border border-amber-200">
              <Phone className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[#016831]">সরাসরি হেল্পলাইন ও হোয়াটসঅ্যাপ</h4>
            <div className="text-xs text-slate-600 space-y-0.5">
              <a href="tel:+8801320761176" className="hover:underline font-bold text-slate-900 block">
                01320-761176
              </a>
              <a href="https://wa.me/8801320761176" target="_blank" rel="noopener noreferrer" className="hover:underline text-emerald-700 block font-medium">
                WhatsApp: 01320-761176
              </a>
              <span className="text-[11px] text-slate-500 block">(সকাল ৯টা - রাত ১০টা)</span>
            </div>
          </div>

          <div className="flex flex-col items-center md:items-start gap-2">
            <div className="p-3 bg-amber-50 text-amber-800 rounded-2xl border border-amber-200">
              <Mail className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[#016831]">ইমেইল ও কর্পোরেট অর্ডার</h4>
            <p className="text-xs text-slate-600">
              satkhiraghor@gmail.com
            </p>
          </div>
        </div>

        {/* Call to action */}
        <div className="text-center pt-4">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#016831] text-white font-bold hover:bg-[#014D24] shadow-md transition-all active:scale-95 text-sm"
          >
            <span>আমাদের খাদ্য সম্ভার দেখুন</span>
            <CheckCircle className="w-4 h-4 text-[#FAB116]" />
          </Link>
        </div>
      </div>
    </div>
  );
}
