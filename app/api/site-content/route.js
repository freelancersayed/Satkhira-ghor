import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import SiteContent from '@/models/SiteContent';
import { requireAdmin } from '@/lib/auth';
import { saveThemeToFile } from '@/lib/themeServer';
import { getCachedData, setCachedData, invalidateCache, sanitizeBase64 } from '@/lib/performance';

export const dynamic = 'force-dynamic';

const PRIVATE_SITE_KEYS = new Set(['pushConfig', 'steadfastConfig']);

// Default initial content fallback
export const defaultSiteContent = {
  hero: {
    badgeText: 'সুন্দরবন ও সাতক্ষীরার খাঁটি খাদ্য সম্ভার',
    title: 'প্রকৃতির সেরা উপহার, \nসরাসরি আপনার খাবার টেবিলে',
    description:
      'সাতক্ষীরার গভীর সুন্দরবনের খাঁটি খলসী ফুলের মধু, প্রাচীন বিলোনা পদ্ধতির দেশি গাওয়া ঘি এবং খাঁটি ঘানি ভাঙা সরিষার তেল। ১০০% বিশুদ্ধ ও কেমিক্যালমুক্ত।',
    image:
      'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&q=80&w=800',
    slides: [
      {
        url: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&q=90&w=1920',
        label: 'সুন্দরবনের খাঁটি মধু',
      },
      {
        url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&q=90&w=1920',
        label: 'জেলেদের তাজা মাছ আহরণ',
      },
      {
        url: 'https://images.unsplash.com/photo-1565031491910-e57fac031c41?auto=format&fit=crop&q=90&w=1920',
        label: 'উপকূলের তাজা চিংড়ি',
      },
      {
        url: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&q=90&w=1920',
        label: 'সাতক্ষীরার বিখ্যাত হিমসাগর আম',
      },
      {
        url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=90&w=1920',
        label: 'খাঁটি দেশি খাদ্য সম্ভার',
      },
    ],
    sideBanner: {
      url: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&q=90&w=1200',
      link: '/products/satkhira-sundarbans-mega-family-combo',
      label: 'মধু স্পেশাল কম্বোপ্যাক অফার',
      showOnMobile: true,
    },
    primaryBtnText: 'পণ্য কিনুন',
    primaryBtnLink: '/shop',
    secondaryBtnText: 'আমাদের গল্প শুনুন',
    secondaryBtnLink: '/about-us',
    stat1Number: '১০০%',
    stat1Label: 'প্রাকৃতিক ও খাঁটি',
    stat2Number: '১২,৫০০+',
    stat2Label: 'সন্তুষ্ট পরিবার',
    stat3Number: '২৪-৪৮ ঘণ্টা',
    stat3Label: 'সারাদেশে ডেলিভারি',
    floatingBadge1Title: 'ল্যাব টেস্টে পরীক্ষিত',
    floatingBadge1Sub: 'শূন্য ভেজাল গ্যারান্টি',
    floatingBadge2Title: 'খাঁটি গাওয়া ঘি',
    floatingBadge2Sub: 'দেশি গরুর দুধের ননী',
    topNotice:
      'সুন্দরবনের খাঁটি মধু ও সাতক্ষীরার খাঁটি গাওয়া ঘিয়ে সারাদেশে ফ্রি ক্যাশ অন ডেলিভারি (১,৪৯৯ টাকার অর্ডারে)',
    helpline: '01320-761176',
  },
  specialBanner: {
    badgeText: 'সরাসরি মৌয়ালদের থেকে সংগৃহীত',
    title: 'খাঁটি সুন্দরবনের কাঁচা মধু চেখে দেখেছেন কি?',
    description:
      'কোনো হিটিং বা পাস্তুরাইজেশন ছাড়া মৌচাকের অক্ষুণ্ণ এনজাইম ও প্রাকৃতিক পরাগরেণু সহ আমরা আপনাদের হাতে তুলে দিচ্ছি শতভাগ খাঁটি মধু।',
    buttonText: 'খলসী মধু অর্ডার করুন',
    buttonLink: '/products/sundarban-raw-honey',
  },
  categorySection: {
    subtitle: 'ক্যাটাগরি সমূহ',
    title: 'উপকূলের তাজা ও ঐতিহ্যবাহী স্বাদ',
    description: 'প্রতিটি পণ্য নিজস্ব তদারকিতে প্রস্তুত ও শতভাগ খাঁটি হওয়ার নিশ্চয়তা',
  },
  flashSale: {
    enabled: true,
    badgeText: 'ফ্ল্যাশ সেল',
    title: 'আজকের ধামাকা অফার',
    durationHours: 12,
    endTime: null,
    productSlugs: [
      'sundarbans-pure-khalsi-honey',
      'traditional-bilona-pure-cow-ghee',
      'satkhira-sundarbans-mega-family-combo',
      'cold-pressed-mustard-oil-ghani',
      'satkhira-heritage-kheer-sandesh',
      'premium-organic-chia-seeds',
    ],
    customOffers: {},
  },
  categories: [],
  brand: {
    name: 'সাতক্ষীরা ঘর',
    tagline: 'Satkhira Ghor • Pure & Organic',
    logoChar: 'স',
    logo: '/uploads/upload_1795353755877_oioatm.png',
  },
  theme: {
    primary: '#016831',
    secondary: '#FAB116',
    buttonBg: '#016831',
    buttonText: '#FFFFFF',
    textColor: '#14241E',
    textHover: '#02833E',
    buttonHoverBg: '#014D24',
  },
  settings: {
    // Payment Numbers
    bkashNumber: '01320-761176',
    bkashType: 'Send Money (Personal)',
    nagadNumber: '01320-761176',
    nagadType: 'Send Money (Personal)',
    rocketNumber: '',

    // Contact & Helpline
    helpline: '01320-761176',
    whatsapp: '01320761176',
    email: 'satkhiraghor@gmail.com',
    supportTime: 'সকাল ৯:০০ - রাত ১০:০০',

    // Delivery & Free Shipping Offer + Courier Auto-Pricing
    freeDeliveryEnabled: true,
    freeDeliveryThreshold: 1499,
    autoCourierPricingEnabled: true,
    insideSatkhiraCharge: 70,
    outsideSatkhiraCharge: 135,
    extraKgCharge: 20,
    codFeeEnabled: true,
    codFeePercent: 1,

    // Store Info & Social
    storeAddress: 'শ্যামনগর রোড, সাতক্ষীরা সদর',
    facebookUrl: 'https://facebook.com',
    youtubeUrl: 'https://youtube.com',

    // Announcement
    topNotice:
      'সুন্দরবনের খাঁটি মধু ও সাতক্ষীরার খাঁটি গাওয়া ঘিয়ে সারাদেশে ফ্রি ক্যাশ অন ডেলিভারি (১,৪৯৯ টাকার অর্ডারে)',

    // Analytics & Conversion Tracking
    gtmId: '',
    pixelId: '',
    gaMeasurementId: '',
    clarityId: '',

    // AI Customer Assistant & Chatbot
    chatEnabled: true,
    chatPosition: 'bottom-right',
    chatDefaultOpen: false,

    // Site-wide SEO & Meta Tags
    seoMetaTitle: 'সাতক্ষীরা ঘর | Satkhira Ghor - খাঁটি ও প্রাকৃতিক পণ্যের ঠিকানা',
    seoMetaDescription:
      'সুন্দরবনের খাঁটি মধু, প্রাচীন বিলোনা পদ্ধতির খাঁটি গাওয়া ঘি, ঘানি ভাঙা সরিষার তেল এবং সাতক্ষীরার ঐতিহ্যবাহী ক্ষীর সন্দেশ। ১০০% নিরাপদ ও কেমিক্যালমুক্ত প্রাকৃতিক খাদ্য সম্ভার।',
    seoOgImage: '',
    seoCanonicalUrl: 'https://satkhiraghor.com',
    seoKeywords:
      'সুন্দরবনের মধু, খাঁটি গাওয়া ঘি, সাতক্ষীরার সন্দেশ, ঘানি ভাঙা সরিষার তেল, Satkhira Ghor',
  },
};

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');
    const cacheKey = `site_content_${key || 'all'}`;

    // Fast In-Memory RAM Cache (< 1ms), invalidated immediately on PUT
    const cached = getCachedData(cacheKey);
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'X-Cache': 'HIT',
        },
      });
    }

    await connectToDatabase();

    if (key) {
      if (PRIVATE_SITE_KEYS.has(key)) {
        return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
      }
      const item = await SiteContent.findOne({ key }).lean();
      const payload = {
        data: item ? item.data : defaultSiteContent[key] || {},
      };
      setCachedData(cacheKey, payload, 60);
      return NextResponse.json(payload, {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'X-Cache': 'MISS',
        },
      });
    }

    const allItems = await SiteContent.find().lean();
    const result = { ...defaultSiteContent };

    allItems.forEach((doc) => {
      if (PRIVATE_SITE_KEYS.has(doc.key)) return;
      if (Array.isArray(doc.data)) {
        result[doc.key] = doc.data;
      } else if (typeof doc.data === 'object' && doc.data !== null && !Array.isArray(result[doc.key])) {
        result[doc.key] = { ...(result[doc.key] || {}), ...doc.data };
      } else {
        result[doc.key] = doc.data;
      }
    });

    const payload = { content: result };
    setCachedData(cacheKey, payload, 60);

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
        'X-Cache': 'MISS',
      },
    });
  } catch (error) {
    console.warn('Site content fetch fallback:', error.message);
    return NextResponse.json({ content: defaultSiteContent });
  }
}

export async function PUT(request) {
  try {
    const adminCheck = await requireAdmin(request);
    if (adminCheck.error) {
      return NextResponse.json(
        { message: adminCheck.error },
        { status: adminCheck.status }
      );
    }

    const { key, data } = await request.json();

    if (!key || !data) {
      return NextResponse.json(
        { message: 'সেকশন কী (key) এবং ডাটা প্রদান করুন' },
        { status: 400 }
      );
    }

    // Auto-convert any Base64 images to static files to prevent database/payload bloat
    const cleanData = await sanitizeBase64(data, `content_${key}`);

    await connectToDatabase();

    const updated = await SiteContent.findOneAndUpdate(
      { key },
      { key, data: cleanData, updatedBy: adminCheck.user.phone || 'admin' },
      { upsert: true, new: true }
    );

    // Sync topNotice to hero section when settings.topNotice updates
    if (key === 'settings' && typeof cleanData.topNotice === 'string') {
      await SiteContent.findOneAndUpdate(
        { key: 'hero' },
        { $set: { 'data.topNotice': cleanData.topNotice } }
      ).catch(() => {});
    }

    invalidateCache('site_content');

    if (key === 'theme') {
      saveThemeToFile(cleanData);
    }

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/shop');
    } catch (e) {
      // ignore
    }

    return NextResponse.json({
      success: true,
      message: 'সেকশনের লেখা ও ছবি সফলভাবে আপডেট করা হয়েছে',
      content: updated,
    });
  } catch (error) {
    console.error('Site content update error:', error);
    return NextResponse.json(
      { message: 'আপডেট করা সম্ভব হয়নি: ' + error.message },
      { status: 500 }
    );
  }
}
