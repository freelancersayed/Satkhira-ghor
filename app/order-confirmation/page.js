'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

function ConfirmationRedirect() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get('orderId') || searchParams.get('q') || searchParams.get('id');

  useEffect(() => {
    if (orderId) {
      router.replace(`/order-confirmation/${encodeURIComponent(orderId)}`);
    } else {
      router.replace('/my-orders');
    }
  }, [orderId, router]);

  return (
    <div className="py-20 text-center bg-[#FDFBF7] min-h-[60vh] flex flex-col items-center justify-center">
      <Loader2 className="w-9 h-9 text-[#016831] animate-spin mb-3" />
      <p className="text-xs text-stone-600 font-bold">অর্ডারের তথ্য রিডাইরেক্ট হচ্ছে...</p>
    </div>
  );
}

export default function OrderConfirmationIndex() {
  return (
    <Suspense fallback={
      <div className="py-20 text-center bg-[#FDFBF7] min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-9 h-9 text-[#016831] animate-spin mb-3" />
      </div>
    }>
      <ConfirmationRedirect />
    </Suspense>
  );
}
