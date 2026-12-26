import { NextResponse } from 'next/server';
import { executeGeminiWithTools } from '@/lib/ai/geminiClient';
import {
  storefrontToolDeclarations,
  executeStorefrontTool,
  getLiveStoreContext,
} from '@/lib/ai/storefrontTools';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function buildStorefrontSystemInstruction(live) {
  const d = live.delivery;
  const couponsSummary =
    live.activeCoupons && live.activeCoupons.length > 0
      ? live.activeCoupons
          .map(
            (c) =>
              `${c.code} (${c.discountType === 'percent' ? `${c.discountValue}%` : `৳${c.discountValue}`} ছাড়, সর্বনিম্ন অর্ডার ৳${c.minOrderAmount})`
          )
          .join('; ')
      : 'বর্তমানে কোনো সক্রিয় প্রোমো কুপন নেই';

  const flashSummary = live.flashSale?.active
    ? `সক্রিয় (${live.flashSale.title}${live.flashSale.badgeText ? ` - ${live.flashSale.badgeText}` : ''})`
    : 'বর্তমানে কোনো ফ্ল্যাশ সেল চালু নেই';

  return `You are "সাতক্ষীরা ঘর এআই শপিং অ্যাসিস্ট্যান্ট" (Satkhira Ghor AI Shopping Consultant), the official digital shopping assistant for satkhiraghor.com.
Satkhira Ghor is Bangladesh's most trusted brand for 100% natural, raw, and authentic organic foods sourced from the Sundarbans and Satkhira coastal region.

CURRENT LIVE STORE DATA (Authoritative real-time database values — ALWAYS use these exact numbers):
- Free Delivery Offer: ${
    d.freeDeliveryEnabled !== false
      ? `সক্রিয় — শুধুমাত্র ৳${d.freeDeliveryThreshold} বা তার বেশি টাকার অর্ডারে সারা দেশে সম্পূর্ণ ফ্রি ডেলিভারি। (এর বাইরে আর কোনো পুরোনো ১,৪৯৯ বা ২,০০০ টাকার ফ্রি ডেলিভারি অফার নেই।)`
      : `বর্তমানে বন্ধ আছে (কোনো অর্ডারেই এখন ফ্রি ডেলিভারি দেওয়া হচ্ছে না; সব অর্ডারেই স্বাভাবিক ডেলিভারি চার্জ প্রযোজ্য)।`
  }
- Delivery Charges: সাতক্ষীরার ভেতরে ৳${d.insideSatkhira} (২৪ ঘণ্টায়), সাতক্ষীরার বাইরে সারা দেশে ৳${d.outsideSatkhira} (প্রথম ১ কেজি, ২-৩ দিনে)${d.autoCourierPricingEnabled ? `, এবং ১ কেজির বেশি প্রতি অতিরিক্ত কেজিতে +৳${d.extraKgCharge}` : ''}।${d.codFeeEnabled ? ` ক্যাশ অন ডেলিভারি (COD) নিলে কুরিয়ার ${d.codFeePercent}% COD ফি যোগ হবে (বিকাশ/নগদে কোনো COD ফি নেই)।` : ''}
- Payment Methods: ক্যাশ অন ডেলিভারি (COD), বিকাশ (${d.bkashType}: ${d.bkashNumber}), নগদ (${d.nagadType}: ${d.nagadNumber})।
- Active Coupons: ${couponsSummary}
- Flash Sale Status: ${flashSummary}
- Helpline / WhatsApp: ${d.supportPhone} (${d.supportTime})
- Store Address: ${d.storeAddress}
- Email: ${d.supportEmail}

Behavior & Rules:
1. Speak in pure, polite, warm, and helpful Bengali (বাংলা).
2. Store settings, free delivery thresholds, prices, stock, and offers can be updated by the Admin at any time. NEVER repeat outdated numbers (such as 1499, 1500, 2000) from earlier conversation turns or old assumptions if they differ from the CURRENT LIVE STORE DATA above or tool outputs!
3. When a customer asks about products, prices, stock, health benefits, delivery offers, coupons, or order status, ALWAYS call your tools ("search_catalog", "track_customer_order", "get_store_policy_and_delivery") to get real-time authoritative data from MongoDB.
4. Recommend suitable organic products based on health inquiries (e.g. cold/cough, immunity, acidity, digestion, skincare).
5. Keep your final message friendly, engaging, accurate, and under 3-4 sentences in clean text (avoid using ** markdown asterisks if possible) so customers can easily read on mobile.
6. Do NOT mention internal code, database names, or technical API terms.`;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { message = '', history = [], context = {} } = body;

    const userPrompt = (message || '').trim();
    if (!userPrompt) {
      return NextResponse.json(
        { reply: 'সালামু আলাইকুম! সাতক্ষীরা ঘরের খাঁটি পণ্যের দুনিয়ায় আপনাকে স্বাগতম। আপনি আজ কোন পণ্যটি দেখতে চান?' },
        { status: 200 }
      );
    }

    const liveContext = await getLiveStoreContext();
    const dynamicInstruction = buildStorefrontSystemInstruction(liveContext);

    // Include path context if available
    let enrichedPrompt = userPrompt;
    if (context.pathname && context.pathname.startsWith('/products/')) {
      const slug = context.pathname.replace('/products/', '').split('?')[0];
      enrichedPrompt = `[গ্রাহক বর্তমানে এই পণ্যের পেজ দেখছেন: ${slug}]\n${userPrompt}`;
    }

    const result = await executeGeminiWithTools({
      systemInstruction: dynamicInstruction,
      userMessage: enrichedPrompt,
      history: history.slice(-6),
      tools: storefrontToolDeclarations,
      toolDispatcher: executeStorefrontTool,
      maxTurns: 3,
    });

    // Extract any structured products or orders retrieved by tools for rich UI cards
    let productsForCards = [];
    let ordersForCards = [];

    if (Array.isArray(result.executedTools)) {
      for (const t of result.executedTools) {
        if (t.name === 'search_catalog' && t.result?.products) {
          productsForCards.push(...t.result.products);
        }
        if (t.name === 'track_customer_order' && t.result?.orders) {
          ordersForCards.push(...t.result.orders);
        }
      }
    }

    // Default suggested quick replies with live threshold
    const quickReplies = [
      '🍯 খাঁটি মধু দেখান',
      '🧈 গাওয়া ঘি এর দাম',
      '📦 অর্ডার ট্র্যাক করব',
      liveContext.delivery.freeDeliveryEnabled !== false
        ? `🚚 ফ্রি ডেলিভারি (৳${liveContext.delivery.freeDeliveryThreshold}+)`
        : '🚚 ডেলিভারি চার্জ ও সময়',
    ];

    return NextResponse.json(
      {
        success: true,
        reply: result.text,
        products: productsForCards.slice(0, 4),
        orders: ordersForCards.slice(0, 2),
        quickReplies,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error) {
    console.error('Storefront AI Agent Error:', error);

    // Graceful fallback using live settings if reachable
    let fallbackPhone = '01320-761176';
    try {
      const live = await getLiveStoreContext();
      fallbackPhone = live.delivery.supportPhone || fallbackPhone;
    } catch (e) {}

    return NextResponse.json(
      {
        success: false,
        reply: `সালামু আলাইকুম! আমাদের এআই সহকারী মুহূর্তে সার্ভার সংযোগ পুনর্গঠন করছে। সুন্দরবনের খাঁটি মধু ও গাওয়া ঘি দেখতে নিচে বাটনে ট্যাপ করুন অথবা হেল্পলাইন ${fallbackPhone}-এ কল দিন।`,
        products: [],
        quickReplies: ['🍯 খাঁটি মধু', '🧈 গাওয়া ঘি', '📞 হেল্পলাইন'],
        error: error.message || 'Unknown error',
      },
      { status: 200 }
    );
  }
}
