import Link from 'next/link';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getPageContent } from '@/lib/getPagesContent';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getPageContent('privacy');
  return {
    title: page?.title ? `${page.title} | সাতক্ষীরা ঘর` : 'গোপনীয়তা নীতি (Privacy Policy) | সাতক্ষীরা ঘর',
    description: page?.subtitle || 'সাতক্ষীরা ঘর গ্রাহকের ব্যক্তিগত তথ্য সুরক্ষা ও গোপনীয়তা রক্ষার অঙ্গীকার করে।',
  };
}

export default async function PrivacyPage() {
  const page = await getPageContent('privacy');

  return (
    <div className="min-h-screen bg-[#FCFBF7] py-8 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#78716C] mb-6">
          <Link href="/" className="hover:text-[#016831]">হোম</Link>
          <span>/</span>
          <span className="text-[#016831] font-bold">গোপনীয়তা নীতি</span>
        </div>

        {/* Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E2D5] shadow-xs mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#016831]/10 text-[#016831] flex items-center justify-center mb-4">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#016831] mb-2">
            {page?.title || 'গোপনীয়তা নীতি (Privacy Policy)'}
          </h1>
          <p className="text-xs sm:text-sm text-[#5B6B64] leading-relaxed">
            {page?.subtitle || 'আপনার ব্যক্তিগত তথ্যের নিরাপত্তা ও গোপনীয়তা রক্ষা করা ‘সাতক্ষীরা ঘর’-এর সর্বোচ্চ অগ্রাধিকার।'}
          </p>
        </div>

        {/* Content */}
        <div className="space-y-6 bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E2D5] shadow-xs text-xs sm:text-sm text-[#3E4A44] leading-relaxed">
          {page?.sections && page.sections.length > 0 ? (
            page.sections.map((sec, idx) => (
              <section key={sec.id || idx} className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-[#016831] flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#FAB116] flex-shrink-0" />
                  <span>{sec.title}</span>
                </h2>
                <p className="whitespace-pre-line text-stone-700 leading-relaxed">
                  {sec.content}
                </p>
              </section>
            ))
          ) : (
            <p className="text-stone-500">গোপনীয়তা নীতি শীঘ্রই আপডেট করা হবে।</p>
          )}
        </div>
      </div>
    </div>
  );
}
