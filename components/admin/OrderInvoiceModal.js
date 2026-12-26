'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { CODE128 } from 'jsbarcode/bin/barcodes/CODE128';
import {
  Printer,
  X,
  Phone,
  FileText,
  Tag,
} from 'lucide-react';
import { deliveryConfig } from '@/lib/deliveryConfig';
import { useSiteContentStore } from '@/store/siteContentStore';

/**
 * Generates an ISO/IEC 15417 standards-compliant Code 128 vector barcode
 * with 10-module left/right quiet zones for real courier barcode scanners.
 */
function buildCode128SvgData(rawCode) {
  const safeCode = String(rawCode || 'SKG-ORDER').replace(/[^\x20-\x7E]/g, '') || 'SKG-ORDER';
  try {
    const encoded = new CODE128(safeCode, {}).encode();
    const bits = encoded?.data || '';
    const quietZone = 10;
    const bars = [];
    let i = 0;
    while (i < bits.length) {
      if (bits[i] === '1') {
        const start = i;
        while (i < bits.length && bits[i] === '1') i++;
        bars.push({ x: start + quietZone, w: i - start });
      } else {
        i++;
      }
    }
    return {
      bars,
      totalWidth: bits.length + quietZone * 2,
      text: safeCode,
    };
  } catch {
    return { bars: [], totalWidth: 100, text: safeCode };
  }
}

/**
 * Generates an ISO/IEC 18004 scannable QR Code SVG path synchronously.
 */
function buildQrSvgData(qrValue) {
  try {
    const qr = QRCode.create(String(qrValue || 'https://satkhiraghor.com'), {
      errorCorrectionLevel: 'M',
    });
    const size = qr.modules.size;
    const data = qr.modules.data;
    const quiet = 2;
    let pathD = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (data[r * size + c]) {
          const x = c + quiet;
          const y = r + quiet;
          pathD += `M${x},${y}h1v1h-1z`;
        }
      }
    }
    return { viewBoxSize: size + quiet * 2, pathD };
  } catch {
    return { viewBoxSize: 25, pathD: '' };
  }
}

export default function OrderInvoiceModal({ order, onClose }) {
  const [printMode, setPrintMode] = useState('invoice'); // 'invoice' | 'shipping_label'
  const [invoicePaper, setInvoicePaper] = useState('a4'); // 'a4' | 'a5'
  const [labelPaper, setLabelPaper] = useState('label_4x6'); // 'label_4x6' | 'label_on_a4'
  const [mounted, setMounted] = useState(false);

  const { content, fetchContent } = useSiteContentStore();
  const liveSettings = content?.settings || {};

  useEffect(() => {
    setMounted(true);
    fetchContent?.(true);
  }, [fetchContent]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isCourierBooked = Boolean(
    order?.courierBooking?.isBooked && order?.courierBooking?.trackingCode
  );
  const trackingNumber = isCourierBooked
    ? String(order.courierBooking.trackingCode).trim()
    : String(order?.orderNumber || 'SKG-ORDER').trim();
  const consignmentId = order?.courierBooking?.consignmentId || '';

  const currentDomain =
    typeof window !== 'undefined' ? window.location.host : 'satkhiraghor.com';
  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://satkhiraghor.com';
  const qrTargetUrl = isCourierBooked
    ? `https://steadfast.com.bd/t/${encodeURIComponent(trackingNumber)}`
    : `${originUrl}/track-order?orderId=${encodeURIComponent(order?.orderNumber || '')}`;

  const barcode = useMemo(() => buildCode128SvgData(trackingNumber), [trackingNumber]);
  const qrSvg = useMemo(() => buildQrSvgData(qrTargetUrl), [qrTargetUrl]);

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const formattedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    : 'আজ';

  const supportPhone =
    liveSettings?.helpline || deliveryConfig.supportPhone || '01320-761176';
  const storeAddress =
    liveSettings?.storeAddress || 'শ্যামনগর রোড, সাতক্ষীরা সদর';

  const fullAddress =
    [
      order.customer?.address,
      order.customer?.upazila,
      order.customer?.district,
      order.customer?.division,
    ]
      .filter(Boolean)
      .join(', ') ||
    [order.customer?.address, order.customer?.city].filter(Boolean).join(', ');

  const totalQty =
    order.items?.reduce((acc, item) => acc + Number(item.quantity || 1), 0) || 1;

  // Resolve exact @page dimensions
  const pageRule =
    printMode === 'shipping_label'
      ? labelPaper === 'label_4x6'
        ? 'size: 100mm 150mm; margin: 3mm;'
        : 'size: A4 portrait; margin: 10mm;'
      : invoicePaper === 'a5'
        ? 'size: A5 portrait; margin: 6mm;'
        : 'size: A4 portrait; margin: 10mm;';

  const isCompactInvoice = invoicePaper === 'a5';

  const printCss = `
    @page {
      ${pageRule}
    }
    @media print {
      html,
      body {
        background: #ffffff !important;
        color: #000000 !important;
        margin: 0 !important;
        padding: 0 !important;
        min-height: 0 !important;
        height: auto !important;
        overflow: visible !important;
      }
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body > *:not(#satkhira-print-portal) {
        display: none !important;
      }
      .no-print {
        display: none !important;
      }
      #satkhira-print-portal {
        display: block !important;
        position: static !important;
        inset: auto !important;
        background: transparent !important;
        padding: 0 !important;
        margin: 0 !important;
        width: 100% !important;
        height: auto !important;
        overflow: visible !important;
      }
      .print-dialog-card {
        border: none !important;
        box-shadow: none !important;
        margin: 0 !important;
        max-width: 100% !important;
        border-radius: 0 !important;
        width: 100% !important;
        overflow: visible !important;
      }
      .print-area {
        padding: 0 !important;
        margin: 0 !important;
        width: 100% !important;
      }
      .print-grid-2 {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      }
      .print-avoid-break {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
      .shipping-label-4x6 {
        width: 94mm !important;
        max-width: 94mm !important;
        max-height: 144mm !important;
        margin: 0 auto !important;
        padding: 3.5mm !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
      .shipping-label-on-a4 {
        width: 100mm !important;
        max-width: 100mm !important;
        min-height: 142mm !important;
        margin: 0 !important;
        padding: 4mm !important;
        box-sizing: border-box !important;
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
    }
  `;

  const modalContent = (
    <div
      id="satkhira-print-portal"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-2 sm:p-4 overflow-y-auto print-dialog-overlay"
    >
      {/* Isolated Print Rules — Hides Admin Dashboard & Forces 1:1 Exact Paper Scale */}
      <style dangerouslySetInnerHTML={{ __html: printCss }} />

      {/* Container - Printable Sheet */}
      <div className="bg-white rounded-3xl max-w-3xl w-full my-4 sm:my-6 border border-[#E8E2D5] shadow-2xl overflow-hidden flex flex-col print-dialog-card">
        {/* Modal Action Header (Hidden during print) */}
        <div className="no-print bg-[#014D24] text-white px-4 sm:px-6 py-4 flex flex-col gap-3">
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-2">
              <Printer className="w-5 h-5 text-[#F59E0B] shrink-0" />
              <div>
                <h3 className="text-sm font-bold">
                  প্রিন্ট সেন্টার: #{order.orderNumber}
                </h3>
                <p className="text-[11px] text-emerald-300">
                  {printMode === 'shipping_label'
                    ? labelPaper === 'label_4x6'
                      ? 'স্টিকার সাইজ: ৪×৬ ইঞ্চি (100×150mm থার্মাল রোল)'
                      : 'পেপার সাইজ: A4 শিটে ৪×৬ ইঞ্চি কাটিং বর্ডার'
                    : invoicePaper === 'a5'
                      ? 'ভাউচার সাইজ: A5 পোর্ট্রেট (148×210mm)'
                      : 'ভাউচার সাইজ: A4 পোর্ট্রেট (210×297mm)'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-white/70 hover:text-white p-1.5 rounded-lg cursor-pointer"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              {/* Sheet Type Selector */}
              <div className="bg-white/10 p-1 rounded-xl flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setPrintMode('invoice')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer ${printMode === 'invoice'
                    ? 'bg-[#F59E0B] text-slate-950 shadow-sm'
                    : 'text-white hover:bg-white/10'
                    }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>ক্যাশ মেমো / ভাউচার</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintMode('shipping_label')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer ${printMode === 'shipping_label'
                    ? 'bg-[#F59E0B] text-slate-950 shadow-sm'
                    : 'text-white hover:bg-white/10'
                    }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>কুরিয়ার লেবেল (৪×৬)</span>
                </button>
              </div>

              {/* Paper Scale Selector */}
              {printMode === 'invoice' ? (
                <div className="bg-white/10 p-1 rounded-xl flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setInvoicePaper('a4')}
                    className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${invoicePaper === 'a4'
                      ? 'bg-white text-[#014D24]'
                      : 'text-emerald-100 hover:bg-white/10'
                      }`}
                  >
                    A4 পেজ
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoicePaper('a5')}
                    className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${invoicePaper === 'a5'
                      ? 'bg-white text-[#014D24]'
                      : 'text-emerald-100 hover:bg-white/10'
                      }`}
                  >
                    A5 (হাফ পেজ)
                  </button>
                </div>
              ) : (
                <div className="bg-white/10 p-1 rounded-xl flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setLabelPaper('label_4x6')}
                    className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${labelPaper === 'label_4x6'
                      ? 'bg-white text-[#014D24]'
                      : 'text-emerald-100 hover:bg-white/10'
                      }`}
                  >
                    ৪×৬ থার্মাল (100×150mm)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLabelPaper('label_on_a4')}
                    className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${labelPaper === 'label_on_a4'
                      ? 'bg-white text-[#014D24]'
                      : 'text-emerald-100 hover:bg-white/10'
                      }`}
                  >
                    A4 পেজে ৪×৬ কাটিং
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট করুন</span>
            </button>
          </div>
        </div>

        {/* ================= OPTION 1: FULL CUSTOMER INVOICE / VOUCHER ================= */}
        {printMode === 'invoice' && (
          <div
            className={`bg-white text-slate-900 print-area mx-auto w-full ${isCompactInvoice
              ? 'p-4 sm:p-5 space-y-3.5 text-[11px] max-w-lg'
              : 'p-5 sm:p-8 space-y-5 text-xs'
              }`}
          >
            {/* Brand Header */}
            <div
              className={`flex justify-between items-start border-b-2 border-[#016831] print-avoid-break ${isCompactInvoice ? 'pb-3' : 'pb-4'
                }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`${isCompactInvoice ? 'w-11 h-11 text-2xl' : 'w-14 h-14 text-3xl'
                    } rounded-2xl bg-[#016831] flex items-center justify-center text-[#F59E0B] font-serif font-black shadow-sm shrink-0`}
                >
                  স
                </div>
                <div>
                  <h1
                    className={`${isCompactInvoice ? 'text-xl' : 'text-2xl'
                      } font-black text-[#016831] tracking-tight leading-tight`}
                  >
                    সাতক্ষীরা ঘর
                  </h1>
                  <p className="text-[10px] font-bold text-amber-700 tracking-wider uppercase">
                    Satkhira Ghor • Pure &amp; Organic Heritage
                  </p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    সুন্দরবনের খাঁটি মধু ও উপকূলের শতভাগ বিশুদ্ধ খাদ্য সম্ভার
                  </p>
                </div>
              </div>

              <div className="text-right space-y-1 shrink-0">
                <div className="inline-block bg-[#016831] text-white px-2.5 py-1 rounded-lg text-[11px] font-black">
                  পার্সেল চালান ও মেমো
                </div>
                <div className="font-mono font-black text-sm text-[#016831]">
                  #{order.orderNumber}
                </div>
                <div className="text-[10px] text-gray-500">{formattedDate}</div>
              </div>
            </div>

            {/* Shipping Addresses Box */}
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 print-grid-2 print-avoid-break ${isCompactInvoice ? 'gap-2.5' : 'gap-4'
                }`}
            >
              {/* Delivery To */}
              <div
                className={`border-2 border-[#016831] rounded-2xl bg-[#FDFBF7] space-y-1.5 relative ${isCompactInvoice ? 'p-3' : 'p-4'
                  }`}
              >
                <div className="absolute top-0 right-0 bg-[#016831] text-white text-[9px] font-black px-2.5 py-0.5 rounded-bl-xl uppercase">
                  প্রাপক (Delivery To)
                </div>
                <div>
                  <span className="text-[10px] text-gray-500">গ্রাহকের নাম:</span>
                  <h2
                    className={`${isCompactInvoice ? 'text-sm' : 'text-base'
                      } font-black text-[#016831]`}
                  >
                    {order.customer?.name}
                  </h2>
                </div>

                <div>
                  <span className="text-[10px] text-gray-500">মোবাইল নম্বর:</span>
                  <div className="text-xs sm:text-sm font-black text-amber-700 font-mono flex items-center gap-1">
                    <Phone className="w-3 h-3 shrink-0" />
                    <span>{order.customer?.phone}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-gray-500">ডেলিভারি ঠিকানা:</span>
                  <p className="font-semibold text-[11px] sm:text-xs text-gray-800 leading-snug">
                    {fullAddress}
                  </p>
                </div>

                {order.customer?.notes && (
                  <div className="pt-1 border-t border-gray-200 text-[10px] text-gray-600">
                    <strong>গ্রাহকের নোট:</strong> {order.customer.notes}
                  </div>
                )}
              </div>

              {/* Sent From */}
              <div
                className={`border border-gray-300 rounded-2xl space-y-1.5 bg-gray-50/70 ${isCompactInvoice ? 'p-3' : 'p-4'
                  }`}
              >
                <div className="text-[10px] font-black text-[#016831] uppercase tracking-wider">
                  প্রেরক (Sender / Brand Office)
                </div>
                <div className="font-bold text-sm text-[#016831]">
                  সাতক্ষীরা ঘর (হেড অফিস)
                </div>
                <p className="text-[11px] text-gray-700">{storeAddress}</p>
                <div className="text-[11px] text-gray-700 font-semibold space-y-0.5 pt-1">
                  <div>হেল্পলাইন: {supportPhone}</div>
                  <div>ওয়েবসাইট: {currentDomain}</div>
                  <div>
                    কুরিয়ার:{' '}
                    {order.courierBooking?.courierName || 'Steadfast / Pathao'}
                  </div>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="space-y-1.5">
              <h3 className="font-bold text-[11px] text-[#016831] uppercase tracking-wider">
                অর্ডারকৃত পণ্যের বিবরণ (Order Items)
              </h3>
              <table className="w-full text-left border-collapse border border-gray-300 rounded-xl overflow-hidden">
                <thead className="bg-[#FDFBF7] text-[#016831] font-bold border-b border-gray-300">
                  <tr>
                    <th className="py-2 px-2.5 border-r border-gray-200 w-10 text-center">
                      নং
                    </th>
                    <th className="py-2 px-2.5 border-r border-gray-200">
                      পণ্যের নাম
                    </th>
                    <th className="py-2 px-2.5 border-r border-gray-200 text-center w-16">
                      পরিমাণ
                    </th>
                    <th className="py-2 px-2.5 border-r border-gray-200 text-right w-20">
                      মূল্য
                    </th>
                    <th className="py-2 px-2.5 text-right w-24">মোট</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {order.items?.map((item, idx) => (
                    <tr key={idx} className="print-avoid-break">
                      <td className="py-1.5 px-2.5 border-r border-gray-200 text-center font-bold text-gray-500">
                        {idx + 1}
                      </td>
                      <td className="py-1.5 px-2.5 border-r border-gray-200">
                        <div className="font-bold text-slate-900">{item.name}</div>
                        {(item.unit || item.variationLabel) && (
                          <div className="text-[10px] text-gray-500">
                            {item.variationLabel || item.unit}
                          </div>
                        )}
                      </td>
                      <td className="py-1.5 px-2.5 border-r border-gray-200 text-center font-bold">
                        {item.quantity} টি
                      </td>
                      <td className="py-1.5 px-2.5 border-r border-gray-200 text-right font-mono">
                        ৳{item.price}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-bold font-mono">
                        ৳{item.price * item.quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Billing Summary */}
            <div className="flex justify-between items-start gap-4 pt-3 border-t-2 border-gray-200 print-avoid-break">
              <div className="space-y-1 text-[11px] text-gray-600">
                <div>
                  পেমেন্ট মেথড:{' '}
                  <span className="font-bold uppercase text-slate-800">
                    {order.paymentMethod}
                  </span>
                </div>
                <div>
                  পেমেন্ট স্ট্যাটাস:{' '}
                  <span
                    className={`font-bold ${order.paymentStatus === 'paid'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                      }`}
                  >
                    {order.paymentStatus === 'paid'
                      ? 'পরিশোধিত (Paid)'
                      : 'ক্যাশ অন ডেলিভারি (বকেয়া)'}
                  </span>
                </div>
                {order.paymentDetails?.transactionId && (
                  <div className="text-[10px] bg-amber-50 p-1.5 rounded-lg border border-amber-200 text-amber-900 mt-1">
                    <div>
                      TrxID:{' '}
                      <strong className="font-mono">
                        {order.paymentDetails.transactionId}
                      </strong>
                    </div>
                    {order.paymentDetails.senderNumber && (
                      <div>
                        প্রেরক নম্বর:{' '}
                        <span className="font-mono">
                          {order.paymentDetails.senderNumber}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="text-right space-y-1 min-w-[165px]">
                <div className="flex justify-between gap-4">
                  <span className="text-gray-600">সাবটোটাল:</span>
                  <span className="font-mono font-semibold">৳{order.subtotal}</span>
                </div>
                {Number(order.discountAmount || 0) > 0 && (
                  <div className="flex justify-between gap-4 text-emerald-700 font-semibold">
                    <span>
                      ছাড় {order.couponCode ? `(${order.couponCode})` : ''}:
                    </span>
                    <span className="font-mono">-৳{order.discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-gray-600">
                    ডেলিভারি চার্জ
                    {Number(order.totalWeightKg || 0) > 0
                      ? ` (${order.totalWeightKg} কেজি)`
                      : ''}
                    :
                  </span>
                  <span className="font-mono font-semibold">
                    {Number(order.deliveryFee || 0) === 0
                      ? 'ফ্রি (৳০)'
                      : `৳${order.deliveryFee}`}
                  </span>
                </div>
                {Number(order.codCharge || 0) > 0 && (
                  <div className="flex justify-between gap-4 text-amber-800">
                    <span>COD চার্জ (১%):</span>
                    <span className="font-mono font-semibold">৳{order.codCharge}</span>
                  </div>
                )}
                <div
                  className={`flex justify-between gap-4 font-black text-[#016831] pt-1.5 border-t border-gray-300 ${isCompactInvoice ? 'text-sm' : 'text-base'
                    }`}
                >
                  <span>সর্বমোট:</span>
                  <span className="font-mono">৳{order.totalAmount}</span>
                </div>
              </div>
            </div>

            {/* Footer Disclaimer */}
            <div className="text-center pt-3 border-t border-gray-200 text-[10px] text-gray-500 print-avoid-break">
              সাতক্ষীরা ঘরের সাথে থাকার জন্য ধন্যবাদ! নিরাপদ ও খাঁটি পণ্যের অঙ্গীকার।
            </div>
          </div>
        )}

        {/* ================= OPTION 2: COURIER SHIPPING LABEL (4x6 THERMAL OR A4 CUT-OUT) ================= */}
        {printMode === 'shipping_label' && (
          <div className="p-4 sm:p-6 bg-white print-area flex justify-center">
            <div
              className={`border-[3px] ${labelPaper === 'label_on_a4'
                ? 'border-dashed border-slate-900 shipping-label-on-a4'
                : 'border-slate-950 shipping-label-4x6'
                } rounded-xl p-3.5 w-full max-w-[378px] space-y-2.5 text-slate-950 font-sans bg-white`}
            >
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-950 pb-2 gap-2">
                <div>
                  <div className="text-lg font-black tracking-tight text-[#016831] leading-none">
                    সাতক্ষীরা ঘর
                  </div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-amber-800 mt-1">
                    Pure &amp; Organic Dispatch
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-black bg-slate-950 text-white px-2 py-0.5 rounded uppercase">
                    {order.courierBooking?.courierName || 'STEADFAST COURIER'}
                  </div>
                  <div className="font-mono text-[9px] font-bold mt-0.5 text-slate-700">
                    #{order.orderNumber}
                  </div>
                </div>
              </div>

              {/* Real Scannable ISO Code128 Barcode + Scannable QR Code */}
              <div className="p-2 bg-slate-50 rounded-lg border border-slate-300 flex items-center justify-between gap-2.5">
                <div className="flex-1 min-w-0 text-center space-y-1">
                  <svg
                    viewBox={`0 0 ${barcode.totalWidth} 36`}
                    className="w-full h-9 mx-auto bg-white rounded px-1 py-0.5 border border-slate-200"
                    preserveAspectRatio="none"
                    shapeRendering="crispEdges"
                    aria-label={`Code128 Barcode ${trackingNumber}`}
                  >
                    <rect x={0} y={0} width={barcode.totalWidth} height={36} fill="#ffffff" />
                    {barcode.bars.map((bar, idx) => (
                      <rect
                        key={idx}
                        x={bar.x}
                        y={2}
                        width={bar.w}
                        height={32}
                        fill="#000000"
                      />
                    ))}
                  </svg>
                  <div className="font-mono text-[10px] font-black tracking-wider text-[#016831] truncate">
                    {isCourierBooked
                      ? `TRK: ${trackingNumber}${consignmentId ? ` • CID: ${consignmentId}` : ''}`
                      : `${trackingNumber} (কুরিয়ারে বুকিং বাকি)`}
                  </div>
                </div>

                {/* Scannable QR Code */}
                <div className="shrink-0 bg-white p-1 rounded border border-slate-300 flex flex-col items-center">
                  <svg
                    viewBox={`0 0 ${qrSvg.viewBoxSize} ${qrSvg.viewBoxSize}`}
                    className="w-[54px] h-[54px]"
                    shapeRendering="crispEdges"
                    aria-label={`QR Code ${qrTargetUrl}`}
                  >
                    <rect
                      x={0}
                      y={0}
                      width={qrSvg.viewBoxSize}
                      height={qrSvg.viewBoxSize}
                      fill="#ffffff"
                    />
                    <path d={qrSvg.pathD} fill="#000000" />
                  </svg>
                  <span className="text-[7px] font-bold text-slate-600 leading-none mt-0.5">
                    {isCourierBooked ? 'STEADFAST QR' : 'TRACK QR'}
                  </span>
                </div>
              </div>

              {/* COD Amount Banner */}
              <div className="bg-[#016831] text-white px-3 py-2 rounded-lg flex justify-between items-center gap-2">
                <div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-100">
                    {order.paymentStatus === 'paid'
                      ? 'অনলাইন পেইড (PREPAID)'
                      : 'ক্যাশ অন ডেলিভারি (COD)'}
                  </div>
                  <div className="text-lg font-black font-mono leading-tight">
                    {order.paymentStatus === 'paid'
                      ? '৳০ (PAID)'
                      : `৳${order.totalAmount}`}
                  </div>
                </div>
                <div className="text-right text-[9px] font-bold bg-white/15 px-2 py-1 rounded space-y-0.5 shrink-0">
                  <div>
                    {order.paymentStatus === 'paid' ? 'PREPAID' : 'COLLECT CASH'}
                  </div>
                  {order.paymentDetails?.transactionId && (
                    <div className="font-mono text-[8px] text-[#F59E0B]">
                      Trx: {order.paymentDetails.transactionId}
                    </div>
                  )}
                </div>
              </div>

              {/* Recipient Information */}
              <div className="border-2 border-slate-950 rounded-lg p-2.5 bg-amber-50/40 space-y-1">
                <div className="text-[9px] font-black uppercase text-slate-600">
                  গ্রাহক / প্রাপক (CONSIGNEE):
                </div>
                <div className="text-sm font-black text-slate-950 leading-tight">
                  {order.customer?.name}
                </div>
                <div className="text-xs font-black font-mono text-amber-900">
                  📞 {order.customer?.phone}
                </div>
                <div className="text-[11px] font-semibold text-slate-900 leading-snug break-words">
                  📍 {fullAddress}
                </div>
                {order.customer?.notes && (
                  <div className="text-[9px] text-slate-700 italic pt-1 border-t border-slate-300 line-clamp-2">
                    নোট: {order.customer.notes}
                  </div>
                )}
              </div>

              {/* Sender Info & Items Summary */}
              <div className="grid grid-cols-2 gap-2 text-[9px] pt-1.5 border-t border-slate-300 leading-snug">
                <div>
                  <strong>প্রেরক:</strong> সাতক্ষীরা ঘর
                  <br />
                  {storeAddress}
                  <br />
                  ফোন: {supportPhone}
                </div>
                <div className="text-right">
                  <strong>তারিখ:</strong> {formattedDate.split(',')[0]}
                  <br />
                  <strong>পণ্য:</strong> {totalQty} টি আইটেম
                  {Number(order.totalWeightKg || 0) > 0
                    ? ` • ${order.totalWeightKg} কেজি`
                    : ''}
                  <br />
                  <strong className="truncate inline-block max-w-full">
                    {order.items
                      ?.slice(0, 2)
                      .map((it) => `${it.name}×${it.quantity}`)
                      .join(', ')}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}
