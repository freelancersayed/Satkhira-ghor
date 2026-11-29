import Link from 'next/link';
import { FileText, CheckCircle2 } from 'lucide-react';
import { getPageContent } from '@/lib/getPagesContent';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getPageContent('terms');
  return {
    title: page?.title ? `${page.title} | সাতক্ষীরা ঘর` : 'ব্যবহারের শর্তাবলি (Terms & Conditions) | সাতক্ষীরা ঘর',
    description: page?.subtitle || 'সাতক্ষীরা ঘর প্ল্যাটফর্মের ওয়েবসাইট ব্যবহার, অনলাইন অর্ডার ও ডেলিভারি সম্পর্কিত নিয়ম ও শর্তাবলি।',
  };
}

export default async function TermsPage() {
  const page = await getPageContent('terms');

  return (
    <div className="min-h-screen bg-[#FCFBF7] py-8 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#78716C] mb-6">
          <Link href="/" className="hover:text-[#016831]">হোম</Link>
          <span>/</span>
          <span className="text-[#016831] font-bold">শর্তাবলি</span>
        </div>

        {/* Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E2D5] shadow-xs mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#016831]/10 text-[#016831] flex items-center justify-center mb-4">
            <FileText className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#016831] mb-2">
            {page?.title || 'ব্যবহারের শর্তাবলি (Terms & Conditions)'}
          </h1>
          <p className="text-xs sm:text-sm text-[#5B6B64] leading-relaxed">
            {page?.subtitle || '‘সাতক্ষীরা ঘর’ ওয়েবসাইটে প্রবেশ ও অনলাইন অর্ডারের মাধ্যমে আপনি নিচের শর্তাবলি মেনে নিতে সম্মত হচ্ছেন।'}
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
            <p className="text-stone-500">শর্তাবলি শীঘ্রই আপডেট করা হবে।</p>
          )}
        </div>
      </div>
    </div>
  );
}
