'use client';

import { useState, useEffect } from 'react';
import {
  Settings,
  CreditCard,
  Phone,
  Truck,
  Globe,
  Save,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  MessageCircle,
  Mail,
  MapPin,
  Clock,
  Sparkles,
  ShieldCheck,
  Percent,
  Activity,
  Search,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useSiteContentStore } from '@/store/siteContentStore';
import { deliveryConfig } from '@/lib/deliveryConfig';

export const DEFAULT_SETTINGS = {
  // Mobile Banking Payment Numbers
  bkashNumber: '01320-761176',
  bkashType: 'Send Money (Personal)',
  nagadNumber: '01320-761176',
  nagadType: 'Send Money (Personal)',
  rocketNumber: '',

  // Customer Support & Contact
  helpline: '01320-761176',
  whatsapp: '01320761176',
  email: 'satkhiraghor@gmail.com',
  supportTime: 'সকাল ৯:০০ - রাত ১০:০০ (প্রতিদিন)',

  // Delivery & Free Shipping Thresholds + Automated Courier Weight & COD Pricing
  freeDeliveryEnabled: true,
  freeDeliveryThreshold: 1499,
  autoCourierPricingEnabled: true,
  insideSatkhiraCharge: 70,
  outsideSatkhiraCharge: 135,
  extraKgCharge: 20,
  codFeeEnabled: true,
  codFeePercent: 1,

  // Physical Location & Social Media Links
  storeAddress: 'শ্যামনগর রোড, সাতক্ষীরা সদর',
  facebookUrl: 'https://facebook.com',
  youtubeUrl: 'https://youtube.com',

  // Top Notice / Announcement Banner
  topNotice:
    'সুন্দরবনের খাঁটি মধু ও সাতক্ষীরার খাঁটি গাওয়া ঘিয়ে সারাদেশে ফ্রি ক্যাশ অন ডেলিভারি (১,৪৯৯ টাকার অর্ডারে)',

  // Analytics & Conversion Tracking (LazyOnload Zero-Lag)
  gtmId: '',
  pixelId: '',
  gaMeasurementId: '',
  clarityId: '',

  // AI Customer Assistant & Chatbot
  chatEnabled: true,
  chatPosition: 'bottom-right', // 'bottom-right' | 'bottom-left'
  chatDefaultOpen: false,

  // Site-wide SEO & Meta Tags
  seoMetaTitle: 'সাতক্ষীরা ঘর | Satkhira Ghor - খাঁটি ও প্রাকৃতিক পণ্যের ঠিকানা',
  seoMetaDescription:
    'সুন্দরবনের খাঁটি মধু, প্রাচীন বিলোনা পদ্ধতির খাঁটি গাওয়া ঘি, ঘানি ভাঙা সরিষার তেল এবং সাতক্ষীরার ঐতিহ্যবাহী ক্ষীর সন্দেশ। ১০০% নিরাপদ ও কেমিক্যালমুক্ত প্রাকৃতিক খাদ্য সম্ভার।',
  seoOgImage: '',
  seoCanonicalUrl: 'https://satkhiraghor.com',
  seoKeywords:
    'সুন্দরবনের মধু, খাঁটি গাওয়া ঘি, সাতক্ষীরার সন্দেশ, ঘানি ভাঙা সরিষার তেল, Satkhira Ghor',
};

const toBanglaNum = (num) => {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => bnDigits[d]);
};

export default function AdminSettingsView({ showNotification }) {
  const { content, updateSection, fetchContent } = useSiteContentStore();
  const [formState, setFormState] = useState(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'payment' | 'support' | 'delivery' | 'store'
  const [copiedTest, setCopiedTest] = useState('');
  const [previewMethod, setPreviewMethod] = useState('bkash');
  const [simCartAmount, setSimCartAmount] = useState(1200);
  const [simWeightKg, setSimWeightKg] = useState(1);

  // Steadfast Courier Live API Integration State
  const [steadfast, setSteadfast] = useState({
    apiKey: '',
    secretKey: '',
    apiKeyMasked: '',
    secretKeyMasked: '',
    enabled: true,
    hasKeys: false,
    balance: null,
    balanceError: '',
    source: 'none',
  });
  const [showSteadfastSecret, setShowSteadfastSecret] = useState(false);
  const [steadfastLoading, setSteadfastLoading] = useState(false);
  const [steadfastTesting, setSteadfastTesting] = useState(false);
  const [steadfastSaving, setSteadfastSaving] = useState(false);

  const loadSteadfastConfig = async (checkBalance = false) => {
    try {
      setSteadfastLoading(true);
      const res = await fetch(`/api/admin/steadfast${checkBalance ? '?checkBalance=1' : ''}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setSteadfast((prev) => ({
          ...prev,
          apiKeyMasked: data.apiKeyMasked || '',
          secretKeyMasked: data.secretKeyMasked || '',
          enabled: data.rawEnabledFlag !== false,
          hasKeys: Boolean(data.hasKeys),
          balance: data.balance !== undefined && data.balance !== null ? data.balance : prev.balance,
          balanceError: data.balanceError || '',
          source: data.source || 'none',
        }));
      }
    } catch (e) {
      console.error('Steadfast settings fetch error:', e);
    } finally {
      setSteadfastLoading(false);
    }
  };

  useEffect(() => {
    fetchContent();
    loadSteadfastConfig(true);
  }, [fetchContent]);

  const handleTestSteadfast = async () => {
    try {
      setSteadfastTesting(true);
      const res = await fetch('/api/admin/steadfast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'test_balance',
          apiKey: steadfast.apiKey || steadfast.apiKeyMasked,
          secretKey: steadfast.secretKey || steadfast.secretKeyMasked,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSteadfast((prev) => ({ ...prev, balance: data.currentBalance, balanceError: '' }));
        showNotification?.(data.message, 'success');
      } else {
        setSteadfast((prev) => ({ ...prev, balanceError: data.message || 'টেস্ট ব্যর্থ' }));
        showNotification?.(data.message || 'Steadfast কানেকশন টেস্ট ব্যর্থ হয়েছে', 'error');
      }
    } catch (err) {
      showNotification?.('টেস্ট করতে সমস্যা হয়েছে: ' + err.message, 'error');
    } finally {
      setSteadfastTesting(false);
    }
  };

  const handleSaveSteadfast = async () => {
    try {
      setSteadfastSaving(true);
      const res = await fetch('/api/admin/steadfast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'save',
          apiKey: steadfast.apiKey || steadfast.apiKeyMasked,
          secretKey: steadfast.secretKey || steadfast.secretKeyMasked,
          enabled: steadfast.enabled,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSteadfast((prev) => ({
          ...prev,
          apiKey: '',
          secretKey: '',
          apiKeyMasked: data.apiKeyMasked || prev.apiKeyMasked,
          secretKeyMasked: data.secretKeyMasked || prev.secretKeyMasked,
          hasKeys: true,
          enabled: Boolean(data.enabled),
          balance: data.currentBalance !== null ? data.currentBalance : prev.balance,
          balanceError: data.verifyWarning || '',
          source: 'database',
        }));
        showNotification?.(data.message, 'success');
      } else {
        showNotification?.(data.message || 'Steadfast কী সেভ করা যায়নি', 'error');
      }
    } catch (err) {
      showNotification?.('সেভ করতে সমস্যা হয়েছে: ' + err.message, 'error');
    } finally {
      setSteadfastSaving(false);
    }
  };

  useEffect(() => {
    if (content?.settings) {
      setFormState((prev) => ({
        ...DEFAULT_SETTINGS,
        ...content.settings,
      }));
    }
  }, [content?.settings]);

  const handleChange = (field, value) => {
    setFormState((prev) => {
      const next = { ...prev, [field]: value };
      // Keep topNotice free-delivery amount synced if it follows the "টাকার অর্ডারে" pattern
      if (field === 'freeDeliveryThreshold' && value !== '' && !isNaN(Number(value))) {
        const formattedBn = toBanglaNum(Number(value).toLocaleString('en-US'));
        if (typeof prev.topNotice === 'string' && /[\d০-৯,]+\s*টাকার অর্ডারে/.test(prev.topNotice)) {
          next.topNotice = prev.topNotice.replace(/[\d০-৯,]+\s*টাকার অর্ডারে/, `${formattedBn} টাকার অর্ডারে`);
        }
      }
      if (field === 'freeDeliveryEnabled') {
        if (!value && typeof prev.topNotice === 'string' && prev.topNotice.includes('ফ্রি')) {
          next.topNotice = 'সাতক্ষীরা ও সুন্দরবনের শতভাগ খাঁটি পণ্য — সারাদেশে দ্রুত ক্যাশ অন ডেলিভারি!';
        } else if (value && typeof prev.topNotice === 'string' && !prev.topNotice.includes('ফ্রি')) {
          const thr = toBanglaNum(Number(prev.freeDeliveryThreshold || 1499).toLocaleString('en-US'));
          next.topNotice = `সুন্দরবনের খাঁটি মধু ও সাতক্ষীরার খাঁটি গাওয়া ঘিয়ে সারাদেশে ফ্রি ক্যাশ অন ডেলিভারি (${thr} টাকার অর্ডারে)`;
        }
      }
      return next;
    });
  };

  const handleCopy = (text, key) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedTest(key);
      setTimeout(() => setCopiedTest(''), 2000);
    }
  };

  const handleSaveSettings = async () => {
    try {
      setSaving(true);
      await updateSection('settings', formState);
      if (showNotification) {
        showNotification(
          'ওয়েবসাইটের সমস্ত সেটিংস সফলভাবে সেভ হয়েছে এবং পুরো সাইটে লাইভ কার্যকর হয়েছে! 🎉',
          'success'
        );
      }
    } catch (err) {
      if (showNotification) {
        showNotification('সেটিংস সেভ করতে সমস্যা হয়েছে: ' + err.message, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (
      confirm(
        'আপনি কি নিশ্চিত যে সকল সেটিংস অফিসিয়াল ডিফল্ট মানে রিসেট করতে চান? আপনার বর্তমান পরিবর্তন মুছে যাবে।'
      )
    ) {
      setFormState(DEFAULT_SETTINGS);
      if (showNotification) {
        showNotification(
          'ডিফল্ট ভ্যালু লোড হয়েছে। স্থায়ীভাবে কার্যকর করতে "সেভ করুন" বাটনে চাপ দিন।',
          'success'
        );
      }
    }
  };

  // Live simulation variables
  const freeOfferEnabled = formState.freeDeliveryEnabled !== false;
  const thresholdNum = Number(formState.freeDeliveryThreshold) || 1499;
  const autoWeightOn = formState.autoCourierPricingEnabled !== false;
  const extraKgChargeNum =
    formState.extraKgCharge !== undefined && formState.extraKgCharge !== ''
      ? Number(formState.extraKgCharge)
      : 20;
  const simExtraKgs = autoWeightOn && simWeightKg > 1 ? Math.max(0, Math.ceil(simWeightKg - 0.0001) - 1) : 0;
  const simWeightExtra = autoWeightOn ? simExtraKgs * extraKgChargeNum : 0;
  const isFreeSim = freeOfferEnabled && simCartAmount >= thresholdNum;
  const insideChargeNum = (Number(formState.insideSatkhiraCharge) || 70) + simWeightExtra;
  const outsideChargeNum = (Number(formState.outsideSatkhiraCharge) || 135) + simWeightExtra;
  const codFeeOn = formState.codFeeEnabled !== false;
  const codPctNum = Number(formState.codFeePercent ?? 1) || 1;
  const simCodFeeOut = codFeeOn ? Math.round(((simCartAmount + (isFreeSim ? 0 : outsideChargeNum)) * codPctNum) / 100) : 0;

  return (
    <div className="space-y-6 pb-20 sm:pb-8 animate-fadeIn">
      {/* ── Top Header Bar ── */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#016831] to-[#014D24] text-[#FAB116] flex items-center justify-center shadow-xs">
              <Settings className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight flex items-center gap-2">
                <span>ওয়েবসাইট ও ব্যবসা সেটিংস</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                  সরাসরি লাইভ
                </span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                বিকাশ/নগদ পেমেন্ট নম্বর, হেল্পলাইন, কাস্টমার কেয়ার, ডেলিভারি চার্জ ও ফ্রি-ডেলিভারি অফার পরিবর্তন করুন।
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons (Desktop) */}
        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95"
            title="সকল ফিল্ড ডিফল্ট মানে ফিরিয়ে নিন"
          >
            <RotateCcw className="w-3.5 h-3.5 text-stone-500" />
            <span>ডিফল্ট</span>
          </button>

          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4 text-[#FAB116]" />
            )}
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'পরিবর্তন সেভ করুন'}</span>
          </button>
        </div>
      </div>

      {/* ── Sub Navigation Tabs ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs font-bold">
        {[
          { id: 'all', label: 'সকল সেটিংস', icon: Settings },
          { id: 'payment', label: 'বিকাশ ও নগদ পেমেন্ট', icon: CreditCard },
          { id: 'support', label: 'হেল্পলাইন ও সাপোর্ট', icon: Phone },
          { id: 'delivery', label: 'ডেলিভারি চার্জ ও অফার', icon: Truck },
          { id: 'courier', label: 'কুরিয়ার ও স্টিডফাস্ট', icon: KeyRound },
          { id: 'store', label: 'ঠিকানা ও সোশ্যাল লিংক', icon: Globe },
          { id: 'analytics', label: 'ট্র্যাকিং ও অ্যানালিটিক্স', icon: Activity },
          { id: 'chat', label: 'AI চ্যাট ও অ্যাসিস্ট্যান্ট', icon: MessageCircle },
          { id: 'seo', label: 'সার্চ ইঞ্জিন ও এসইও (SEO)', icon: Search },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-[#016831] text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50 hover:text-stone-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#FAB116]' : 'text-stone-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ═════════════════════════════════════════════════════════════════
            বাম ও মাঝে: মূল সেটিংস ফর্ম কার্ডসমূহ
            ═════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-2 space-y-6">
          {/* ── ১. বিকাশ ও নগদ মোবাইল ব্যাংকিং পেমেন্ট নম্বর সেটিংস ── */}
          {(activeTab === 'all' || activeTab === 'payment') && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-pink-100 text-[#E2136E] flex items-center justify-center">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900">
                      বিকাশ ও নগদ পেমেন্ট সেটিংস
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      চেকআউট পেজে গ্রাহক এই নম্বরগুলোতে পেমেন্ট পাঠাবে
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md border border-stone-200">
                  Checkout Sync
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* bKash Phone */}
                <div className="p-3.5 bg-pink-50/50 rounded-xl border border-pink-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#E2136E] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#E2136E]" />
                      <span>বিকাশ নম্বর (bKash)</span>
                    </label>
                    <span className="text-[10px] font-bold text-pink-700 bg-pink-100 px-2 py-0.5 rounded-full">
                      bKash Personal
                    </span>
                  </div>
                  <input
                    type="text"
                    value={formState.bkashNumber}
                    onChange={(e) => handleChange('bkashNumber', e.target.value)}
                    placeholder="যেমন: 01320761176 বা 01320-761176"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-pink-300 font-mono text-xs sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#E2136E]/30 focus:border-[#E2136E]"
                  />
                  <div>
                    <label className="block text-[10px] font-bold text-stone-600 mb-1">
                      পেমেন্ট অ্যাকাউন্ট ধরন
                    </label>
                    <input
                      type="text"
                      value={formState.bkashType}
                      onChange={(e) => handleChange('bkashType', e.target.value)}
                      placeholder="Send Money (Personal)"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-pink-200 text-xs text-stone-700 focus:outline-none focus:border-[#E2136E]"
                    />
                  </div>
                </div>

                {/* Nagad Phone */}
                <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#D97706] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#D97706]" />
                      <span>নগদ নম্বর (Nagad)</span>
                    </label>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                      Nagad Personal
                    </span>
                  </div>
                  <input
                    type="text"
                    value={formState.nagadNumber}
                    onChange={(e) => handleChange('nagadNumber', e.target.value)}
                    placeholder="যেমন: 01320761176 বা 01320-761176"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-amber-300 font-mono text-xs sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#D97706]/30 focus:border-[#D97706]"
                  />
                  <div>
                    <label className="block text-[10px] font-bold text-stone-600 mb-1">
                      পেমেন্ট অ্যাকাউন্ট ধরন
                    </label>
                    <input
                      type="text"
                      value={formState.nagadType}
                      onChange={(e) => handleChange('nagadType', e.target.value)}
                      placeholder="Send Money (Personal)"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-amber-200 text-xs text-stone-700 focus:outline-none focus:border-[#D97706]"
                    />
                  </div>
                </div>
              </div>

              {/* Rocket (Optional) */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  রকেট নম্বর (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={formState.rocketNumber}
                  onChange={(e) => handleChange('rocketNumber', e.target.value)}
                  placeholder="যেমন: 01320761176-8 (ঐচ্ছিক)"
                  className="w-full px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 font-mono text-xs text-stone-800 focus:outline-none focus:border-[#016831]"
                />
              </div>
            </div>
          )}

          {/* ── ২. হেল্পলাইন, হোয়াটসঅ্যাপ ও কাস্টমার সাপোর্ট সেটিংস ── */}
          {(activeTab === 'all' || activeTab === 'support') && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-[#016831] flex items-center justify-center">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900">
                      হেল্পলাইন ও কাস্টমার সাপোর্ট
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      হেডার, ফুটার, কাস্টমার এআই চ্যাট ও মোবাইল নেভিগেশনে ব্যবহৃত তথ্য
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200">
                  Global Contacts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Helpline Phone */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    হটলাইন / হেল্পলাইন নম্বর <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formState.helpline}
                      onChange={(e) => handleChange('helpline', e.target.value)}
                      placeholder="যেমন: 01320-761176"
                      className="w-full px-3 py-2 pr-9 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 font-medium focus:outline-none focus:border-[#016831]"
                    />
                    <Phone className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <p className="text-[10px] text-stone-500 mt-0.5">
                    গ্রাহক এই নম্বরে সরাসরি কল দিয়ে কথা বলতে পারবেন।
                  </p>
                </div>

                {/* WhatsApp Phone */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    হোয়াটসঅ্যাপ নম্বর (WhatsApp) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formState.whatsapp}
                      onChange={(e) => handleChange('whatsapp', e.target.value)}
                      placeholder="যেমন: 01320761176"
                      className="w-full px-3 py-2 pr-9 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 font-medium focus:outline-none focus:border-[#016831]"
                    />
                    <MessageCircle className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <p className="text-[10px] text-stone-500 mt-0.5">
                    সরাসরি হোয়াটসঅ্যাপ চ্যাটের জন্য এই নম্বর স্বয়ংক্রিয় লিংক হিসেবে তৈরি হবে।
                  </p>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    যোগাযোগের ইমেইল <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={formState.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="satkhiraghor@gmail.com"
                      className="w-full px-3 py-2 pr-9 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 font-medium focus:outline-none focus:border-[#016831]"
                    />
                    <Mail className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Support Time */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    সাপোর্ট সময়সূচী
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={formState.supportTime}
                      onChange={(e) => handleChange('supportTime', e.target.value)}
                      placeholder="যেমন: সকাল ৯:০০ - রাত ১০:০০ (প্রতিদিন)"
                      className="w-full px-3 py-2 pr-9 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 font-medium focus:outline-none focus:border-[#016831]"
                    />
                    <Clock className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── ৩. ডেলিভারি চার্জ ও ফ্রি-ডেলিভারি অফার সেটিংস ── */}
          {(activeTab === 'all' || activeTab === 'delivery') && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900">
                      ডেলিভারি চার্জ ও ফ্রি-ডেলিভারি অফার
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      স্বয়ংক্রিয় ডেলিভারি ফি ক্যালকুলেশন ও ফ্রি শিপিং অফার নিয়ন্ত্রণ
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-amber-50 text-amber-900 px-2 py-0.5 rounded-md border border-amber-200">
                  Rate Engine
                </span>
              </div>

              {/* Free Delivery Offer Highlight Box with ON/OFF Toggle */}
              <div
                className={`p-4 rounded-2xl border space-y-3 transition-all ${
                  freeOfferEnabled
                    ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-emerald-200'
                    : 'bg-stone-50 border-stone-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs sm:text-sm font-black text-[#016831] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FAB116]" />
                    <span>ফ্রি-ডেলিভারি অফার (On / Off)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={freeOfferEnabled}
                      onChange={(e) => handleChange('freeDeliveryEnabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-300 peer-checked:bg-[#016831] rounded-full relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                    <span
                      className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                        freeOfferEnabled
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {freeOfferEnabled
                        ? `সক্রিয় (৳${toBanglaNum(formState.freeDeliveryThreshold)}+ ফ্রি)`
                        : 'বন্ধ আছে (OFF)'}
                    </span>
                  </label>
                </div>

                {freeOfferEnabled ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-stone-600">৳</span>
                      <input
                        type="number"
                        min="0"
                        step="50"
                        required
                        value={formState.freeDeliveryThreshold}
                        onChange={(e) => handleChange('freeDeliveryThreshold', e.target.value)}
                        placeholder="1499"
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-emerald-300 font-mono text-sm sm:text-base font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#016831]/20 focus:border-[#016831]"
                      />
                    </div>
                    <p className="text-[11px] text-emerald-900 leading-relaxed">
                      💡 গ্রাহকের কার্টের পণ্যের মোট মূল্য <strong>৳{toBanglaNum(formState.freeDeliveryThreshold)}</strong> বা তার বেশি হলে সিস্টেম স্বয়ংক্রিয়ভাবে ডেলিভারি চার্জ সম্পূর্ণ মাফ (ফ্রি) করে দেবে।
                    </p>
                  </>
                ) : (
                  <p className="text-[11px] text-red-800 bg-red-50/70 border border-red-200 rounded-xl p-2.5 leading-relaxed font-semibold">
                    ⏸️ ফ্রি ডেলিভারি অফার বর্তমানে বন্ধ আছে। যেকোনো মূল্যের অর্ডারেই নির্ধারিত ডেলিভারি চার্জ (৳{toBanglaNum(insideChargeNum)} / ৳{toBanglaNum(outsideChargeNum)}) প্রযোজ্য হবে এবং কার্ট/চ্যাটবট কোথাও ফ্রি ডেলিভারি দেখাবে না।
                  </p>
                )}
              </div>

              {/* 2-Tier Standard Delivery Rates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Inside Satkhira */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-1.5">
                  <label className="block text-xs font-bold text-stone-800">
                    সাতক্ষীরার ভেতরে ডেলিভারি চার্জ (টাকা)
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-500">৳</span>
                    <input
                      type="number"
                      min="0"
                      value={formState.insideSatkhiraCharge}
                      onChange={(e) => handleChange('insideSatkhiraCharge', e.target.value)}
                      placeholder="70"
                      className="w-full px-3 py-1.5 rounded-xl bg-white border border-stone-300 font-mono text-xs sm:text-sm font-bold text-stone-900 focus:outline-none focus:border-[#016831]"
                    />
                  </div>
                  <span className="text-[10px] text-stone-500 block">
                    হোম ডেলিভারি (আনুমানিক ২৪ ঘণ্টা)
                  </span>
                </div>

                {/* Outside Satkhira */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-1.5">
                  <label className="block text-xs font-bold text-stone-800">
                    সাতক্ষীরার বাইরে সারাদেশে ডেলিভারি চার্জ (টাকা)
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-500">৳</span>
                    <input
                      type="number"
                      min="0"
                      value={formState.outsideSatkhiraCharge}
                      onChange={(e) => handleChange('outsideSatkhiraCharge', e.target.value)}
                      placeholder="135"
                      className="w-full px-3 py-1.5 rounded-xl bg-white border border-stone-300 font-mono text-xs sm:text-sm font-bold text-stone-900 focus:outline-none focus:border-[#016831]"
                    />
                  </div>
                  <span className="text-[10px] text-stone-500 block">
                    প্রথম ১ কেজি বেস চার্জ (Steadfast রেট: ৳১৩৫)
                  </span>
                </div>
              </div>

              {/* Automated Weight Surcharge & 1% COD Fee Engine */}
              <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-stone-900 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-[#016831]" />
                      <span>অটো ওজন ও ১% COD কুরিয়ার ক্যালকুলেটর (Steadfast রেট)</span>
                    </h4>
                    <p className="text-[11px] text-stone-600">
                      কার্টের মোট ওজন ১ কেজির বেশি হলে এবং COD সিলেক্ট করলে অটোমেটিক কুরিয়ার চার্জ হিসাব হবে
                    </p>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#016831]">
                    <input
                      type="checkbox"
                      checked={formState.autoCourierPricingEnabled !== false}
                      onChange={(e) => handleChange('autoCourierPricingEnabled', e.target.checked)}
                      className="w-4 h-4 accent-[#016831] cursor-pointer"
                    />
                    <span>অটো ওজন রেট চালু</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-1.5">
                    <label className="block text-xs font-bold text-stone-800">
                      প্রতি অতিরিক্ত কেজিতে চার্জ (৳ / কেজি)
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-stone-500">+৳</span>
                      <input
                        type="number"
                        min="0"
                        value={formState.extraKgCharge ?? 20}
                        onChange={(e) => handleChange('extraKgCharge', e.target.value)}
                        placeholder="20"
                        className="w-full px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-300 font-mono text-xs font-bold text-stone-900 focus:outline-none focus:border-[#016831]"
                      />
                    </div>
                    <span className="text-[10px] text-stone-500 block">
                      ১ কেজির বেশি প্রতিটি কেজির জন্য যোগ হবে (Steadfast: +৳২০/কেজি)
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-stone-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-stone-800">
                        COD চার্জ (% হারে)
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-amber-800">
                        <input
                          type="checkbox"
                          checked={formState.codFeeEnabled !== false}
                          onChange={(e) => handleChange('codFeeEnabled', e.target.checked)}
                          className="w-3.5 h-3.5 accent-[#016831] cursor-pointer"
                        />
                        <span>COD ফি চালু</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={formState.codFeePercent ?? 1}
                        onChange={(e) => handleChange('codFeePercent', e.target.value)}
                        placeholder="1"
                        className="w-full px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-300 font-mono text-xs font-bold text-stone-900 focus:outline-none focus:border-[#016831]"
                      />
                      <span className="text-xs font-bold text-stone-500">%</span>
                    </div>
                    <span className="text-[10px] text-stone-500 block">
                      শুধু Cash on Delivery অর্ডারে যোগ হবে (বিকাশ/নগদে ০%)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── ৪. ঠিকানা, হেডার নোটিস ও সোশ্যাল মিডিয়া লিংক ── */}
          {(activeTab === 'all' || activeTab === 'store') && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900">
                      ঠিকানা, নোটিস ও সোশ্যাল মিডিয়া
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      ফুটার ঠিকানা, হেডার নোটিশ ব্যানার ও ব্র্যান্ড পেজ লিংক
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-blue-50 text-blue-900 px-2 py-0.5 rounded-md border border-blue-200">
                  Branding
                </span>
              </div>

              {/* Store Address */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  স্টোর / অফিসের ঠিকানা (ফুটার ও ইনভয়েস ভাউচারে প্রদর্শিত)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formState.storeAddress}
                    onChange={(e) => handleChange('storeAddress', e.target.value)}
                    placeholder="যেমন: শ্যামনগর রোড, সাতক্ষীরা সদর, খুলনা বিভাগ, বাংলাদেশ"
                    className="w-full px-3 py-2 pr-9 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                  <MapPin className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Header Announcement / Top Notice */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  হেডার টপ নোটিস ব্যানার টেক্সট
                </label>
                <textarea
                  rows={2}
                  value={formState.topNotice}
                  onChange={(e) => handleChange('topNotice', e.target.value)}
                  placeholder="সুন্দরবনের খাঁটি মধু ও সাতক্ষীরার খাঁটি গাওয়া ঘিয়ে সারাদেশে ফ্রি ক্যাশ অন ডেলিভারি (১,৪৯৯ টাকার অর্ডারে)"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831] resize-none"
                />
              </div>

              {/* Social Media Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    ফেসবুক পেজ লিংক (Facebook URL)
                  </label>
                  <input
                    type="url"
                    value={formState.facebookUrl}
                    onChange={(e) => handleChange('facebookUrl', e.target.value)}
                    placeholder="https://facebook.com/satkhiraghor"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    ইউটিউব চ্যানেল লিংক (YouTube URL)
                  </label>
                  <input
                    type="url"
                    value={formState.youtubeUrl}
                    onChange={(e) => handleChange('youtubeUrl', e.target.value)}
                    placeholder="https://youtube.com/@satkhiraghor"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════
              সেকশন ৫: ট্র্যাকিং ও অ্যানালিটিক্স সেটিংস (GTM, Pixel, GA4, Clarity)
              ═════════════════════════════════════════════════════════════════ */}
          {(activeTab === 'all' || activeTab === 'analytics') && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900">
                      অ্যানালিটিক্স ও কনভার্সন ট্র্যাকিং
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      GTM, Meta Pixel, GA4 ও Clarity আইডি দিয়ে বিজ্ঞাপন ও সেলস ট্র্যাক করুন
                    </p>
                  </div>
                </div>
                <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  <span>সুপার ফাস্ট lazyOnload</span>
                </span>
              </div>

              {/* Informative Speed Guarantee Notice */}
              <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl flex items-start gap-2.5 text-xs text-purple-950">
                <ShieldCheck className="w-4 h-4 text-purple-700 flex-shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold">জিরো-ল্যাগ (Zero-Lag) স্পিড গ্যারান্টি:</span> প্রতিটি স্ক্রিপ্ট Next.js-এর <code className="bg-white px-1.5 py-0.5 rounded text-[11px] font-mono border border-purple-200 font-bold">lazyOnload</code> মোডে পেজের সব ইমেজ ও কনটেন্ট শতভাগ লোড হওয়ার পরই কেবল ব্যাকগ্রাউন্ডে রান করবে। ফলে ওয়েবসাইটের লোডিং স্পিডে কোনো প্রভাব পড়বে না।
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {/* 1. Google Tag Manager (GTM) */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-600" />
                      <span>Google Tag Manager (GTM)</span>
                    </label>
                    <span className="text-[10px] text-stone-400 font-mono">GTM-XXXXXXX</span>
                  </div>
                  <input
                    type="text"
                    value={formState.gtmId || ''}
                    onChange={(e) => handleChange('gtmId', e.target.value)}
                    placeholder="যেমন: GTM-ABCD123"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                  <p className="text-[10px] text-stone-500">
                    GTM আইডি দিলে অন্যান্য ট্যাগ সরাসরি GTM ড্যাশবোর্ড থেকে হ্যান্ডেল করতে পারবেন।
                  </p>
                </div>

                {/* 2. Meta (Facebook) Pixel */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500" />
                      <span>Meta (Facebook) Pixel ID</span>
                    </label>
                    <span className="text-[10px] text-stone-400 font-mono">Numeric ID</span>
                  </div>
                  <input
                    type="text"
                    value={formState.pixelId || ''}
                    onChange={(e) => handleChange('pixelId', e.target.value)}
                    placeholder="যেমন: 123456789012345"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                  <p className="text-[10px] text-stone-500">
                    ফেসবুক অ্যাডস রিটার্গেটিং ও সেলস কনভার্সন ট্র্যাক করতে মেটা পিক্সেল আইডি দিন।
                  </p>
                </div>

                {/* 3. Google Analytics 4 (GA4) */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      <span>Google Analytics 4 (GA4) ID</span>
                    </label>
                    <span className="text-[10px] text-stone-400 font-mono">G-XXXXXXXXXX</span>
                  </div>
                  <input
                    type="text"
                    value={formState.gaMeasurementId || ''}
                    onChange={(e) => handleChange('gaMeasurementId', e.target.value)}
                    placeholder="যেমন: G-ABC123XYZ0"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                  <p className="text-[10px] text-stone-500">
                    ভিজিটর ট্রাফিক, পেজভিউ ও ফুল ই-কমার্স ফানেল অ্যানালাইসিস করতে মেজারমেন্ট আইডি দিন।
                  </p>
                </div>

                {/* 4. Microsoft Clarity */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-600" />
                      <span>Microsoft Clarity Project ID</span>
                    </label>
                    <span className="text-[10px] text-stone-400 font-mono">Project ID</span>
                  </div>
                  <input
                    type="text"
                    value={formState.clarityId || ''}
                    onChange={(e) => handleChange('clarityId', e.target.value)}
                    placeholder="যেমন: n8qabcdefg"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                  <p className="text-[10px] text-stone-500">
                    ভিজিটরদের লাইভ স্ক্রিন ব্রাউজিং ভিডিও রেকর্ডিং ও হিটম্যাপ দেখতে ক্ল্যারিটি আইডি দিন।
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════
              সেকশন ৬: কাস্টমার AI চ্যাট ও ড্র্যাগেবল অ্যাসিস্ট্যান্ট সেটিংস
              ═════════════════════════════════════════════════════════════════ */}
          {(activeTab === 'all' || activeTab === 'chat') && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-[#016831] flex items-center justify-center">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900">
                      কাস্টমার AI চ্যাট ও ড্র্যাগেবল অ্যাসিস্ট্যান্ট
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      ওয়েবসাইটের ভাসমান AI সহকারী অন/অফ এবং অবস্থান (ডান/বাম) নির্ধারণ করুন
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200">
                  AI Widget
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Chat Enabled Toggle */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-800">
                      AI চ্যাটবট সক্রিয় অবস্থা
                    </label>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        formState.chatEnabled !== false
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {formState.chatEnabled !== false ? 'সক্রিয় (Active)' : 'বন্ধ (Disabled)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleChange('chatEnabled', true)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                        formState.chatEnabled !== false
                          ? 'bg-[#016831] text-white border-[#016831] shadow-xs'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      চালু রাখুন
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange('chatEnabled', false)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                        formState.chatEnabled === false
                          ? 'bg-red-600 text-white border-red-600 shadow-xs'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      বন্ধ রাখুন
                    </button>
                  </div>
                  <p className="text-[10px] text-stone-500">
                    বন্ধ রাখলে স্টোরফ্রন্টে ভাসমান AI বাটন ও চ্যাট উইন্ডো সম্পূর্ণ হাইড থাকবে।
                  </p>
                </div>

                {/* Chat Position Picker */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-stone-800">
                      স্ক্রিনে চ্যাট উইজেটের অবস্থান
                    </label>
                    <span className="text-[10px] font-mono text-stone-500">
                      {formState.chatPosition === 'bottom-left' ? 'নিচে বামে' : 'নিচে ডানে'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleChange('chatPosition', 'bottom-right')}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                        (formState.chatPosition || 'bottom-right') === 'bottom-right'
                          ? 'bg-[#016831] text-white border-[#016831] shadow-xs'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      নিচে ডানে (ডিফল্ট)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange('chatPosition', 'bottom-left')}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all border ${
                        formState.chatPosition === 'bottom-left'
                          ? 'bg-[#016831] text-white border-[#016831] shadow-xs'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      নিচে বামে
                    </button>
                  </div>
                  <p className="text-[10px] text-stone-500">
                    মোবাইলে অর্ডার বাটন ও বটম ন্যাভবারের সাথে কোনো সংঘাত হবে না (সেফ মার্জিনে রাখা হয়েছে)।
                  </p>
                </div>
              </div>

              {/* Informative Features List */}
              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 text-xs text-emerald-950 space-y-1">
                <span className="font-bold flex items-center gap-1.5 text-[#016831]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FAB116]" />
                  <span>AI চ্যাটবটের স্মার্ট ও ফ্লেক্সিবল ফিচারসমূহ:</span>
                </span>
                <ul className="list-disc list-inside text-[11px] text-stone-700 space-y-0.5 pt-1">
                  <li><strong>ড্র্যাগেবল হেডার:</strong> গ্রাহক তার পছন্দমতো যেকোনো স্থানে চ্যাটবক্স সরিয়ে নিতে পারবেন।</li>
                  <li><strong>মিনিমাইজ বাটন:</strong> চ্যাট চালু রেখেই চ্যাটবক্স সংকুচিত করে সুন্দর বাবলে নামিয়ে রাখা যায়।</li>
                  <li><strong>মোবাইল অপ্টিমাইজড (৩৯০ পিক্সেল):</strong> স্ক্রিনের অর্ডার বাটন বা ফিক্সড বাটন কখনোই ঢাকবে না।</li>
                </ul>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════
              সেকশন ৭: সার্চ ইঞ্জিন ও এসইও (Site-wide SEO & Meta Tags)
              ═════════════════════════════════════════════════════════════════ */}
          {(activeTab === 'all' || activeTab === 'seo') && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center">
                    <Search className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900">
                      সাইট-ওয়াইড সার্চ ইঞ্জিন ও এসইও (SEO)
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      গুগল সার্চ ও সোশ্যাল মিডিয়া শেয়ারে প্রদর্শিত মেটা টাইটেল, বিবরণ ও ওজি ইমেজ
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-teal-50 text-teal-800 px-2 py-0.5 rounded-md border border-teal-200">
                  Google & OG
                </span>
              </div>

              {/* Site Meta Title */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  ডিফল্ট সাইট মেটা টাইটেল (Meta Title)
                </label>
                <input
                  type="text"
                  value={formState.seoMetaTitle || ''}
                  onChange={(e) => handleChange('seoMetaTitle', e.target.value)}
                  placeholder="সাতক্ষীরা ঘর | Satkhira Ghor - খাঁটি ও প্রাকৃতিক পণ্যের ঠিকানা"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                />
                <p className="text-[10px] text-stone-500 mt-0.5">
                  গুগল সার্চে নীল রঙের হেডলাইন হিসেবে প্রদর্শিত হয় (সর্বোচ্চ ৬০-৭০ অক্ষর প্রস্তাবিত)।
                </p>
              </div>

              {/* Site Meta Description */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  ডিফল্ট মেটা বিবরণ (Meta Description)
                </label>
                <textarea
                  rows={3}
                  value={formState.seoMetaDescription || ''}
                  onChange={(e) => handleChange('seoMetaDescription', e.target.value)}
                  placeholder="সুন্দরবনের খাঁটি মধু, প্রাচীন বিলোনা পদ্ধতির খাঁটি গাওয়া ঘি, ঘানি ভাঙা সরিষার তেল এবং সাতক্ষীরার ঐতিহ্যবাহী ক্ষীর সন্দেশ..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831] resize-none"
                />
                <p className="text-[10px] text-stone-500 mt-0.5">
                  গুগল সার্চ রেজাল্ট ও ফেসবুক শেয়ারে প্রদর্শিত বিবরণ (১২০-১৬০ অক্ষর প্রস্তাবিত)।
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Canonical URL */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    ক্যানোনিকাল ইউআরএল (Canonical URL)
                  </label>
                  <input
                    type="url"
                    value={formState.seoCanonicalUrl || ''}
                    onChange={(e) => handleChange('seoCanonicalUrl', e.target.value)}
                    placeholder="https://satkhiraghor.com"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                </div>

                {/* Open Graph Image URL */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    সোশ্যাল শেয়ার থাম্বনেইল (OG Image URL)
                  </label>
                  <input
                    type="text"
                    value={formState.seoOgImage || ''}
                    onChange={(e) => handleChange('seoOgImage', e.target.value)}
                    placeholder="যেমন: /uploads/og_banner.jpg"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                </div>
              </div>

              {/* SEO Keywords */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  সাইট কি-ওয়ার্ডস (কমা দিয়ে আলাদা)
                </label>
                <input
                  type="text"
                  value={formState.seoKeywords || ''}
                  onChange={(e) => handleChange('seoKeywords', e.target.value)}
                  placeholder="সুন্দরবনের মধু, খাঁটি গাওয়া ঘি, সাতক্ষীরার সন্দেশ, ঘানি ভাঙা সরিষার তেল, Satkhira Ghor"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831]"
                />
              </div>

              {/* Google Snippet Live Preview */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                  গুগল সার্চ প্রিভিউ (SERP Preview)
                </span>
                <div className="space-y-0.5">
                  <div className="text-xs font-mono text-emerald-800 truncate">
                    {formState.seoCanonicalUrl || 'https://satkhiraghor.com'}
                  </div>
                  <div className="text-sm font-bold text-blue-700 hover:underline cursor-pointer leading-tight">
                    {formState.seoMetaTitle || 'সাতক্ষীরা ঘর | Satkhira Ghor - খাঁটি ও প্রাকৃতিক পণ্যের ঠিকানা'}
                  </div>
                  <div className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                    {formState.seoMetaDescription || 'সুন্দরবনের খাঁটি মধু, প্রাচীন বিলোনা পদ্ধতির খাঁটি গাওয়া ঘি, ঘানি ভাঙা সরিষার তেল...'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── ৭. কুরিয়ার ও স্টিডফাস্ট লাইভ API সংযোগ (Steadfast Courier) ── */}
          {(activeTab === 'all' || activeTab === 'courier') && (
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-[#016831] flex items-center justify-center">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-stone-900">
                      Steadfast Courier লাইভ API সেটিংস
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      অ্যাডমিন প্যানেল থেকে সরাসরি ১-ক্লিকে Steadfast-এ পার্সেল এন্ট্রি ও লাইভ ট্র্যাকিং ম্যানেজ করুন
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                    steadfast.hasKeys && steadfast.enabled
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {steadfast.hasKeys && steadfast.enabled
                    ? '● লাইভ সংযুক্ত (Active)'
                    : steadfast.hasKeys
                      ? 'সংরক্ষিত (নিষ্ক্রিয়)'
                      : 'কী সেট করা হয়নি'}
                </span>
              </div>

              {/* Balance & Status Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#016831]" />
                    <span className="text-xs font-bold text-stone-700">Steadfast ব্যালেন্স:</span>
                  </div>
                  <span className="text-sm font-black font-mono text-[#016831]">
                    {steadfastLoading
                      ? 'লোড হচ্ছে...'
                      : steadfast.balance !== null
                        ? `৳${Number(steadfast.balance).toLocaleString('en-US')}`
                        : 'যাচাই বাকি'}
                  </span>
                </div>

                <label className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-bold text-stone-800">
                    লাইভ Steadfast বুকিং চালু রাখুন
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(steadfast.enabled)}
                    onChange={(e) =>
                      setSteadfast((prev) => ({ ...prev, enabled: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#016831] cursor-pointer"
                  />
                </label>
              </div>

              {steadfast.balanceError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{steadfast.balanceError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Steadfast API Key
                  </label>
                  <input
                    type="text"
                    value={steadfast.apiKey}
                    onChange={(e) =>
                      setSteadfast((prev) => ({ ...prev, apiKey: e.target.value }))
                    }
                    placeholder={steadfast.apiKeyMasked || 'আপনার Steadfast Api-Key পেস্ট করুন'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white font-mono text-xs text-stone-900 focus:outline-none focus:border-[#016831]"
                  />
                  {steadfast.apiKeyMasked && !steadfast.apiKey && (
                    <span className="text-[10px] text-emerald-700 font-mono mt-1 block">
                      সেভ করা কী: {steadfast.apiKeyMasked}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Steadfast Secret Key
                  </label>
                  <div className="relative">
                    <input
                      type={showSteadfastSecret ? 'text' : 'password'}
                      value={steadfast.secretKey}
                      onChange={(e) =>
                        setSteadfast((prev) => ({ ...prev, secretKey: e.target.value }))
                      }
                      placeholder={steadfast.secretKeyMasked || 'আপনার Steadfast Secret-Key পেস্ট করুন'}
                      className="w-full pl-3 pr-9 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white font-mono text-xs text-stone-900 focus:outline-none focus:border-[#016831]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSteadfastSecret((v) => !v)}
                      className="absolute right-2.5 top-2 text-stone-400 hover:text-stone-700 cursor-pointer"
                      aria-label="Toggle secret visibility"
                    >
                      {showSteadfastSecret ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {steadfast.secretKeyMasked && !steadfast.secretKey && (
                    <span className="text-[10px] text-emerald-700 font-mono mt-1 block">
                      সেভ করা সিক্রেট: {steadfast.secretKeyMasked}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
                <span className="text-[11px] text-stone-500">
                  নিরাপত্তার জন্য Secret Key কখনো ওয়েবসাইটের পাবলিক সাইডে প্রকাশ হয় না।
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTestSteadfast}
                    disabled={steadfastTesting}
                    className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-[#016831] text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${steadfastTesting ? 'animate-spin' : ''}`} />
                    <span>{steadfastTesting ? 'যাচাই হচ্ছে...' : 'কানেকশন ও ব্যালেন্স টেস্ট'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSteadfast}
                    disabled={steadfastSaving}
                    className="px-4 py-2 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5 text-[#FAB116]" />
                    <span>{steadfastSaving ? 'সেভ হচ্ছে...' : 'Steadfast কী সেভ করুন'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ═════════════════════════════════════════════════════════════════
            ডান পাশে: লাইভ ইন্টারেক্টিভ প্রিভিউ ও সিমুলেশন প্যানেল
            ═════════════════════════════════════════════════════════════════ */}
        <div className="space-y-6">
          {/* লাইভ প্রিভিউ ১: চেকআউট মোবাইল ব্যাংকিং পেমেন্ট উইজেট */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="text-xs font-black text-stone-800 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#016831]" />
                <span>চেকআউট পেজে প্রিভিউ</span>
              </span>
              <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-lg text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewMethod('bkash')}
                  className={`px-2 py-0.5 rounded-md transition-all ${
                    previewMethod === 'bkash'
                      ? 'bg-[#E2136E] text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  bKash
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMethod('nagad')}
                  className={`px-2 py-0.5 rounded-md transition-all ${
                    previewMethod === 'nagad'
                      ? 'bg-[#F7941D] text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Nagad
                </button>
              </div>
            </div>

            {/* Checkout Widget Card */}
            <div
              className={`p-3.5 rounded-xl border space-y-2.5 transition-all ${
                previewMethod === 'bkash'
                  ? 'bg-pink-50/70 border-pink-200'
                  : 'bg-amber-50/70 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-stone-900">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    {previewMethod === 'bkash'
                      ? 'বিকাশ (bKash) পেমেন্ট'
                      : 'নগদ (Nagad) পেমেন্ট'}
                  </span>
                </span>
                <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-stone-200 font-mono">
                  প্রদেয়: ৳১,৫০০
                </span>
              </div>

              {/* Number and copy preview */}
              <div className="bg-white p-2.5 rounded-xl border border-stone-200 flex items-center justify-between gap-2 shadow-2xs">
                <div>
                  <span className="text-[9px] font-bold text-stone-500 uppercase block">
                    {previewMethod === 'bkash' ? formState.bkashType : formState.nagadType}:
                  </span>
                  <span className="text-sm font-black font-mono tracking-wider text-stone-900">
                    {previewMethod === 'bkash' ? formState.bkashNumber : formState.nagadNumber}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      previewMethod === 'bkash'
                        ? formState.bkashNumber
                        : formState.nagadNumber,
                      'preview_btn'
                    )
                  }
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 text-white shadow-2xs ${
                    copiedTest === 'preview_btn'
                      ? 'bg-emerald-600'
                      : previewMethod === 'bkash'
                      ? 'bg-[#E2136E] hover:bg-[#C2105C]'
                      : 'bg-[#F7941D] hover:bg-[#D97706]'
                  }`}
                >
                  {copiedTest === 'preview_btn' ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedTest === 'preview_btn' ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                </button>
              </div>

              <p className="text-[10px] text-stone-500 italic">
                * গ্রাহক চেকআউট পেজে ঠিক এভাবে নম্বর কপি করে পেমেন্ট করতে পারবে।
              </p>
            </div>
          </div>

          {/* লাইভ প্রিভিউ ২: ফ্রি-ডেলিভারি অফার সিমুলেটর */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="text-xs font-black text-stone-800 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-amber-600" />
                <span>ফ্রি ডেলিভারি অফার সিমুলেটর</span>
              </span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                অফার টেস্ট
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-600">কার্ট টেস্ট অ্যামাউন্ট:</span>
                <span className="font-mono font-bold text-[#016831]">
                  ৳{toBanglaNum(simCartAmount)}
                </span>
              </div>
              <input
                type="range"
                min="500"
                max="3000"
                step="100"
                value={simCartAmount}
                onChange={(e) => setSimCartAmount(Number(e.target.value))}
                className="w-full accent-[#016831] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-stone-400 font-mono">
                <span>৳৫০০</span>
                <span>৳১,৫০০</span>
                <span>৳৩,০০০</span>
              </div>

              {/* Weight Slider for Courier Auto-Rate Simulator */}
              <div className="pt-2 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600">পার্সেল ওজন (Weight):</span>
                  <span className="font-mono font-bold text-[#016831]">
                    {toBanglaNum(simWeightKg)} কেজি
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="5"
                  step="0.5"
                  value={simWeightKg}
                  onChange={(e) => setSimWeightKg(Number(e.target.value))}
                  className="w-full accent-[#FAB116] cursor-pointer"
                />
              </div>
            </div>

            {/* Simulation Status Card */}
            <div
              className={`p-3 rounded-xl border text-xs space-y-1 transition-all ${
                isFreeSim
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-stone-50 border-stone-200 text-stone-800'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span>ডেলিভারি স্ট্যাটাস:</span>
                <span
                  className={`px-2 py-0.5 rounded-md font-black ${
                    !freeOfferEnabled
                      ? 'bg-red-100 text-red-800'
                      : isFreeSim
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {!freeOfferEnabled
                    ? '⏸️ ফ্রি অফার বন্ধ আছে'
                    : isFreeSim
                      ? '🎉 সম্পূর্ণ ফ্রি ডেলিভারি!'
                      : 'চার্জ প্রযোজ্য'}
                </span>
              </div>

              {!freeOfferEnabled ? (
                <p className="text-[11px] text-stone-600 pt-1">
                  অফার বন্ধ থাকায় সব অর্ডারে স্বাভাবিক ডেলিভারি চার্জ প্রযোজ্য হবে।
                </p>
              ) : !isFreeSim ? (
                <p className="text-[11px] text-stone-600 pt-1">
                  আরও <strong>৳{toBanglaNum(thresholdNum - simCartAmount)}</strong> টাকার পণ্য কিনলে ডেলিভারি ফ্রি হবে।
                </p>
              ) : (
                <p className="text-[11px] text-emerald-800 pt-1 font-medium">
                  কার্ট ৳{toBanglaNum(thresholdNum)} এর সমান বা বেশি হওয়ায় ডেলিভারি চার্জ ৳০ ধরা হয়েছে।
                </p>
              )}

              <div className="pt-2 border-t border-stone-200/60 grid grid-cols-2 gap-1 text-[10px] text-stone-600">
                <div>
                  সাতক্ষীরা সদর:{' '}
                  <strong className="text-stone-900">
                    {isFreeSim ? 'ফ্রি' : `৳${insideChargeNum}`}
                  </strong>
                </div>
                <div>
                  অন্যান্য জেলা:{' '}
                  <strong className="text-stone-900">
                    {isFreeSim ? 'ফ্রি' : `৳${outsideChargeNum}`}
                  </strong>
                </div>
                {codFeeOn && (
                  <div className="col-span-2 text-amber-900 pt-0.5">
                    COD ফি ({codPctNum}% সারাদেশে):{' '}
                    <strong>+৳{simCodFeeOut}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* লাইভ প্রিভিউ ৩: হেল্পলাইন ও ফুটার যোগাযোগ প্রিভিউ */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-3">
            <span className="text-xs font-black text-stone-800 flex items-center gap-1.5 pb-2 border-b border-stone-100">
              <Phone className="w-4 h-4 text-blue-600" />
              <span>যোগাযোগ চ্যানেল প্রিভিউ</span>
            </span>

            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 border border-stone-100">
                <Phone className="w-3.5 h-3.5 text-stone-500" />
                <span className="text-stone-600">কল:</span>
                <span className="font-bold text-stone-900 font-mono ml-auto">
                  {formState.helpline}
                </span>
              </div>

              <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 border border-emerald-100">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-800">WhatsApp:</span>
                <span className="font-bold text-emerald-950 font-mono ml-auto">
                  {formState.whatsapp}
                </span>
              </div>

              <div className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 border border-stone-100">
                <Mail className="w-3.5 h-3.5 text-stone-500" />
                <span className="text-stone-600">ইমেইল:</span>
                <span className="font-medium text-stone-900 font-mono text-[11px] ml-auto truncate max-w-[140px]">
                  {formState.email}
                </span>
              </div>
            </div>
          </div>

          {/* লাইভ প্রিভিউ ৪: ট্র্যাকিং ও অ্যানালিটিক্স লাইভ স্ট্যাটাস */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 text-xs font-black text-stone-800">
              <span className="flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-purple-600" />
                <span>ট্র্যাকিং স্ট্যাটাস প্রিভিউ</span>
              </span>
              <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full font-bold">
                lazyOnload
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              {[
                { name: 'Google Tag Manager', val: formState.gtmId, placeholder: 'GTM নেই' },
                { name: 'Meta (FB) Pixel', val: formState.pixelId, placeholder: 'Pixel নেই' },
                { name: 'Google Analytics 4', val: formState.gaMeasurementId, placeholder: 'GA4 নেই' },
                { name: 'Microsoft Clarity', val: formState.clarityId, placeholder: 'Clarity নেই' },
              ].map((t) => (
                <div key={t.name} className="flex items-center justify-between p-2 rounded-lg bg-stone-50 border border-stone-100">
                  <span className="text-stone-700 font-medium text-[11px]">{t.name}</span>
                  {t.val?.trim() ? (
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                      <span>সক্রিয়</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-stone-400 bg-stone-100 px-2 py-0.5 rounded">
                      {t.placeholder}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* লাইভ প্রিভিউ ৫: AI চ্যাট উইজেট লাইভ অবস্থান প্রিভিউ */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 text-xs font-black text-stone-800">
              <span className="flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>AI চ্যাট উইজেট প্রিভিউ</span>
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  formState.chatEnabled !== false
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-100 text-stone-500'
                }`}
              >
                {formState.chatEnabled !== false ? 'অনলাইন' : 'অফলাইন'}
              </span>
            </div>

            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-stone-600">অবস্থান:</span>
                <span className="font-bold text-stone-900">
                  {formState.chatPosition === 'bottom-left' ? 'নিচে বামে' : 'নিচে ডানে'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-600">ড্র্যাগ ও মুভ:</span>
                <span className="font-bold text-emerald-700">সক্রিয় (Movable)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-600">মোবাইল সেফ প্যাডিং:</span>
                <span className="font-mono text-stone-700">74px (অর্ডার বাটন সেফ)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── মোবাইলের জন্য স্টিকি বটম সেভ বার ── */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-stone-200 p-2.5 px-3 flex items-center justify-between gap-2 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
        <button
          type="button"
          onClick={handleResetDefaults}
          className="flex items-center gap-1 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-stone-700 active:scale-95 text-xs font-bold"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>ডিফল্ট</span>
        </button>

        <button
          type="button"
          onClick={handleSaveSettings}
          disabled={saving}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#016831] text-white text-xs font-black shadow-md transition-all active:scale-95 disabled:opacity-50"
        >
          {saving ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5 text-[#FAB116]" />
          )}
          <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সেভ করুন'}</span>
        </button>
      </div>
    </div>
  );
}
