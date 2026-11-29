import Link from 'next/link';
import { RotateCcw, ShieldCheck, Truck, CheckCircle2 } from 'lucide-react';
import { getPageContent } from '@/lib/getPagesContent';

export const revalidate = 60;

export async function generateMetadata() {
  const page = await getPageContent('refund');
  return {
    title: page?.title ? `${page.title} | সাতক্ষীরা ঘর` : 'রিটার্ন ও রিফান্ড পলিসি | সাতক্ষীরা ঘর',
    description: page?.subtitle || 'সাতক্ষীরা ঘরের ১০০% খাঁটি পণ্যের নিশ্চয়তা ও সহজ রিটার্ন/রিফান্ড নীতি।',
  };
}

export default async function RefundPolicyPage() {
  const page = await getPageContent('refund');

  return (
    <div className="min-h-screen bg-[#FCFBF7] py-8 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#78716C] mb-6">
          <Link href="/" className="hover:text-[#016831]">হোম</Link>
          <span>/</span>
          <span className="text-[#016831] font-bold">রিটার্ন ও রিফান্ড পলিসি</span>
        </div>

        {/* Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E2D5] shadow-xs mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#016831]/10 text-[#016831] flex items-center justify-center mb-4">
            <RotateCcw className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#016831] mb-2">
            {page?.title || 'রিটার্ন ও রিফান্ড পলিসি (Return & Refund Policy)'}
          </h1>
          <p className="text-xs sm:text-sm text-[#5B6B64] leading-relaxed">
            {page?.subtitle || '‘সাতক্ষীরা ঘর’-এ আমরা প্রতিটি পণ্যের শতভাগ বিশুদ্ধতা ও গুণগত মান নিশ্চিত করি।'}
          </p>
        </div>

        {/* Dynamic Policy Sections */}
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
            <p className="text-stone-500">পলিসি বিবরণ শীঘ্রই আপডেট করা হবে।</p>
          )}

          {/* Contact Box */}
          <div className="pt-6 border-t border-[#E8E2D5] bg-[#FAF8F5] p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-sm text-[#016831]">রিটার্ন সংক্রান্ত যেকোনো প্রয়োজনে যোগাযোগ করুন</h3>
              <p className="text-xs text-[#78716C] mt-0.5">আমাদের কাস্টমার কেয়ার প্রতিনিধি আপনাকে তাৎক্ষণিক সহায়তা করবেন</p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/shop"
                className="px-4 py-2 bg-[#016831] text-white rounded-xl text-xs font-bold hover:bg-[#014D24] transition-colors"
              >
                পণ্য দেখতে যান
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
