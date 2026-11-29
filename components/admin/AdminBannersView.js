'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Check,
  AlertTriangle,
  Upload,
  Link as LinkIcon,
  Layers,
  Sparkles,
  Smartphone,
  Eye,
  ExternalLink,
} from 'lucide-react';
import { useSiteContentStore } from '@/store/siteContentStore';
import ImageUploadInput from '@/components/common/ImageUploadInput';

export default function AdminBannersView() {
  const { content, fetchContent, updateSection } = useSiteContentStore();
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // 1st Banner (Hero Slider) State
  const [slides, setSlides] = useState([]);
  const [newSlide, setNewSlide] = useState({
    url: '',
    link: '/shop',
    label: '',
  });
  const [showAddSlide, setShowAddSlide] = useState(false);

  // 2nd Banner (Side Banner) State
  const [sideBanner, setSideBanner] = useState({
    url: '',
    link: '/products/sundarban-raw-honey',
    label: 'স্পেশাল অফার',
    showOnMobile: true,
  });

  // Special Banner Section State
  const [specialBanner, setSpecialBanner] = useState({
    badgeText: 'সরাসরি মৌয়ালদের থেকে সংগৃহীত',
    title: 'খাঁটি সুন্দরবনের কাঁচা মধু চেখে দেখেছেন কি?',
    description: 'কোনো হিটিং বা পাস্তুরাইজেশন ছাড়া মৌচাকের অক্ষুণ্ণ এনজাইম ও প্রাকৃতিক পরাগরেণু সহ আমরা আপনাদের হাতে তুলে দিচ্ছি শতভাগ খাঁটি মধু।',
    buttonText: 'খলসী মধু অর্ডার করুন',
    buttonLink: '/products/sundarban-raw-honey',
  });

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  useEffect(() => {
    const hero = content?.hero || {};

    // Normalize slides
    let initialSlides = [];
    if (Array.isArray(hero.slides) && hero.slides.length > 0) {
      initialSlides = hero.slides.map((s) => {
        if (typeof s === 'string') return { url: s, link: '/shop', label: 'ব্যানার' };
        if (s && typeof s === 'object') {
          return {
            url: s.url || '',
            link: s.link || '/shop',
            label: s.label || 'ব্যানার',
          };
        }
        return { url: '', link: '/shop', label: '' };
      }).filter((s) => s.url);
    }
    setSlides(initialSlides);

    // Side Banner
    if (hero.sideBanner && typeof hero.sideBanner === 'object') {
      setSideBanner({
        url: hero.sideBanner.url || '',
        link: hero.sideBanner.link || '/products/sundarban-raw-honey',
        label: hero.sideBanner.label || 'স্পেশাল অফার',
        showOnMobile: hero.sideBanner.showOnMobile !== false,
      });
    } else if (typeof hero.sideBanner === 'string') {
      setSideBanner({
        url: hero.sideBanner,
        link: '/products/sundarban-raw-honey',
        label: 'স্পেশাল অফার',
        showOnMobile: true,
      });
    }

    // Special Banner
    const sb = content?.specialBanner || {};
    setSpecialBanner({
      badgeText: sb.badgeText || 'সরাসরি মৌয়ালদের থেকে সংগৃহীত',
      title: sb.title || 'খাঁটি সুন্দরবনের কাঁচা মধু চেখে দেখেছেন কি?',
      description: sb.description || 'কোনো হিটিং বা পাস্তুরাইজেশন ছাড়া মৌচাকের অক্ষুণ্ণ এনজাইম ও প্রাকৃতিক পরাগরেণু সহ আমরা আপনাদের হাতে তুলে দিচ্ছি শতভাগ খাঁটি মধু।',
      buttonText: sb.buttonText || 'খলসী মধু অর্ডার করুন',
      buttonLink: sb.buttonLink || '/products/sundarban-raw-honey',
    });
  }, [content?.hero, content?.specialBanner]);

  // Slide reordering
  const handleMoveSlide = (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slides.length) return;

    const newSlides = [...slides];
    const temp = newSlides[index];
    newSlides[index] = newSlides[targetIndex];
    newSlides[targetIndex] = temp;
    setSlides(newSlides);
  };

  // Delete slide
  const handleDeleteSlide = (index) => {
    const newSlides = slides.filter((_, i) => i !== index);
    setSlides(newSlides);
  };

  // Edit slide field
  const handleSlideChange = (index, field, value) => {
    const updated = [...slides];
    updated[index] = { ...updated[index], [field]: value };
    setSlides(updated);
  };

  // Add slide
  const handleAddSlide = () => {
    if (!newSlide.url) {
      setErrorMsg('দয়া করে স্লাইডের ছবি নির্বাচন করুন বা URL দিন');
      return;
    }
    setSlides([...slides, { ...newSlide }]);
    setNewSlide({ url: '', link: '/shop', label: '' });
    setShowAddSlide(false);
  };

  // Save all banners
  const handleSave = async (e) => {
    if (e) e.preventDefault();
    try {
      setLoading(true);
      setErrorMsg('');

      const heroPayload = {
        ...(content?.hero || {}),
        slides: slides.map((s) => ({
          url: s.url,
          link: s.link || '/shop',
          label: s.label || 'ব্যানার',
        })),
        sideBanner: {
          url: sideBanner.url || '',
          link: sideBanner.link || '/products/sundarban-raw-honey',
          label: sideBanner.label || 'স্পেশাল অফার',
          showOnMobile: Boolean(sideBanner.showOnMobile),
        },
      };

      const specialBannerPayload = {
        badgeText: specialBanner.badgeText,
        title: specialBanner.title,
        description: specialBanner.description,
        buttonText: specialBanner.buttonText,
        buttonLink: specialBanner.buttonLink,
      };

      await Promise.all([
        updateSection('hero', heroPayload),
        updateSection('specialBanner', specialBannerPayload),
      ]);

      setNotification('ব্যানার ও হোমপেজ সেটিংস সফলভাবে সেভ করা হয়েছে!');
      setTimeout(() => setNotification(''), 3500);
    } catch (err) {
      setErrorMsg(err.message || 'সেভ করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* ── Notification & Error Alerts ── */}
      {notification && (
        <div className="bg-emerald-50 border border-emerald-300 text-[#016831] px-4 py-3 rounded-2xl flex items-center gap-2 text-sm font-bold shadow-sm animate-fadeIn">
          <Check className="w-5 h-5 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-2xl flex items-center gap-2 text-sm font-bold shadow-sm animate-fadeIn">
          <AlertTriangle className="w-5 h-5 text-red-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ── Header ── */}
      <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#016831] to-emerald-700 text-white flex items-center justify-center shadow-md">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#016831]">হোমপেজ ব্যানার ব্যবস্থাপনা</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ১ম স্লাইডার ব্যানার, ২য় সাইড ব্যানার এবং স্পেশাল প্রমোশনাল ব্যানার সরাসরি এখান থেকে পরিবর্তন করুন।
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-2.5 bg-[#016831] hover:bg-emerald-900 text-white font-bold text-sm rounded-xl transition-all shadow-md hover:scale-[1.02] cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4 text-[#F59E0B]" />
          <span>{loading ? 'সংরক্ষণ হচ্ছে...' : 'সব ব্যানার সেভ করুন'}</span>
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ১ম সেকশন: প্রধান ব্যানার স্লাইডার (Hero Slider)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-100 text-[#016831] flex items-center justify-center text-xs font-black">
                ১
              </span>
              <span>প্রধান ব্যানার স্লাইডার (Hero Slider)</span>
              <span className="text-xs bg-emerald-100 text-[#016831] px-2.5 py-0.5 rounded-full font-bold">
                {slides.length} টি স্লাইড
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              ওয়েবসাইটের শীর্ষে চলমান বড় ব্যানার। ছবি আপলোড করুন, লিঙ্ক নির্ধারণ করুন এবং ড্র্যাগ বা আপ/ডাউন বাটনে ক্রম সাজান।
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddSlide(!showAddSlide)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#016831] font-bold text-xs rounded-xl transition-colors border border-emerald-200 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন স্লাইড যোগ করুন</span>
          </button>
        </div>

        {/* New Slide Modal / Form */}
        {showAddSlide && (
          <div className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D5] space-y-4">
            <h4 className="font-bold text-sm text-[#016831]">নতুন স্লাইড তৈরি করুন</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <ImageUploadInput
                  value={newSlide.url}
                  onChange={(url) => setNewSlide({ ...newSlide, url })}
                  label="স্লাইড ব্যানার ছবি"
                  required={true}
                  helpText="সুপারিশকৃত সাইজ: ১৬০০ x ৬৫০ পিক্সেল"
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">স্লাইডের নাম / লেবেল</label>
                  <input
                    type="text"
                    value={newSlide.label}
                    onChange={(e) => setNewSlide({ ...newSlide, label: e.target.value })}
                    placeholder="যেমন: সুন্দরবনের খাঁটি মধু"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ক্লিক করলে যে লিংকে যাবে</label>
                  <input
                    type="text"
                    value={newSlide.link}
                    onChange={(e) => setNewSlide({ ...newSlide, link: e.target.value })}
                    placeholder="/shop বা /products/sundarban-raw-honey"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleAddSlide}
                    className="px-4 py-2 bg-[#016831] hover:bg-emerald-900 text-white font-bold text-xs rounded-xl transition-all"
                  >
                    স্লাইড যুক্ত করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddSlide(false)}
                    className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold text-xs rounded-xl transition-all"
                  >
                    বাতিল
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Existing Slides List */}
        {slides.length === 0 ? (
          <div className="text-center py-10 bg-stone-50 rounded-2xl border border-dashed border-stone-200">
            <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-2" />
            <p className="text-xs text-stone-500 font-medium">কোনো স্লাইড যোগ করা নেই। 'নতুন স্লাইড যোগ করুন' এ ক্লিক করুন।</p>
          </div>
        ) : (
          <div className="space-y-4">
            {slides.map((slide, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl border border-[#E8E2D5] bg-[#FCFBF7] hover:border-[#016831]/30 transition-all"
              >
                {/* Slide Number & Order Arrows */}
                <div className="flex sm:flex-col items-center gap-1">
                  <span className="w-7 h-7 rounded-xl bg-emerald-100 text-[#016831] flex items-center justify-center text-xs font-bold">
                    {idx + 1}
                  </span>
                  <div className="flex sm:flex-col gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSlide(idx, 'up')}
                      className="p-1 rounded-lg bg-white border border-stone-200 text-stone-600 hover:bg-emerald-50 hover:text-[#016831] disabled:opacity-30 disabled:pointer-events-none"
                      title="উপরে নিন"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === slides.length - 1}
                      onClick={() => handleMoveSlide(idx, 'down')}
                      className="p-1 rounded-lg bg-white border border-stone-200 text-stone-600 hover:bg-emerald-50 hover:text-[#016831] disabled:opacity-30 disabled:pointer-events-none"
                      title="নিচে নিন"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Thumbnail Preview */}
                <div className="relative w-full sm:w-44 h-24 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0">
                  {slide.url ? (
                    <Image
                      src={slide.url}
                      alt={slide.label || `স্লাইড ${idx + 1}`}
                      fill
                      className="object-cover"
                      sizes="176px"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">
                      ছবি নেই
                    </div>
                  )}
                </div>

                {/* Slide Details Editor */}
                <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">লেবেল / শিরোনাম</label>
                    <input
                      type="text"
                      value={slide.label || ''}
                      onChange={(e) => handleSlideChange(idx, 'label', e.target.value)}
                      placeholder="স্লাইডের নাম"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">টার্গেট লিংক (URL)</label>
                    <input
                      type="text"
                      value={slide.link || ''}
                      onChange={(e) => handleSlideChange(idx, 'link', e.target.value)}
                      placeholder="/shop"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDeleteSlide(idx)}
                    className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors"
                    title="স্লাইড মুছে ফেলুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ২য় সেকশন: ছোট সাইড ব্যানার (Side Banner)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-black">
              ২
            </span>
            <span>২নং সাইড ব্যানার (স্লাইডারের পাশের ব্যানার)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            প্রধান স্লাইডারের ডানপাশে প্রদর্শিত ছোট প্রমোশনাল ব্যানার (পল্লী বাজার স্টাইল)।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="space-y-4">
            <ImageUploadInput
              value={sideBanner.url}
              onChange={(url) => setSideBanner({ ...sideBanner, url })}
              label="সাইড ব্যানারের ছবি"
              helpText="সুপারিশকৃত সাইজ: ৫৫০ x ৬৫০ পিক্সেল"
            />

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="showOnMobile"
                checked={sideBanner.showOnMobile}
                onChange={(e) => setSideBanner({ ...sideBanner, showOnMobile: e.target.checked })}
                className="w-4 h-4 accent-[#016831] rounded"
              />
              <label htmlFor="showOnMobile" className="text-xs font-bold text-slate-700 cursor-pointer">
                মোবাইল স্ক্রিনেও এই ব্যানারটি দেখান
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ব্যানার লেবেল</label>
              <input
                type="text"
                value={sideBanner.label}
                onChange={(e) => setSideBanner({ ...sideBanner, label: e.target.value })}
                placeholder="স্পেশাল অফার"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ক্লিক করলে যে লিংকে যাবে</label>
              <input
                type="text"
                value={sideBanner.link}
                onChange={(e) => setSideBanner({ ...sideBanner, link: e.target.value })}
                placeholder="/products/sundarban-raw-honey"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
              />
            </div>

            {sideBanner.url && (
              <div className="mt-3">
                <span className="block text-[11px] font-bold text-slate-500 mb-1">বর্তমান ছবির প্রিভিউ:</span>
                <div className="relative w-40 h-44 rounded-xl overflow-hidden border border-stone-200 bg-stone-50">
                  <Image
                    src={sideBanner.url}
                    alt={sideBanner.label || 'সাইড ব্যানার'}
                    fill
                    className="object-cover"
                    sizes="160px"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ৩য় সেকশন: স্পেশাল অফার ব্যানার (Special Promo Banner)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-emerald-100 text-[#016831] flex items-center justify-center text-xs font-black">
              ৩
            </span>
            <span>স্পেশাল অফার ব্যানার (মাঝের সবুজ প্রমো ব্যানার)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            হোমপেজের মাঝখানে প্রদর্শিত কাঁচা মধুর আকর্ষণীয় প্রমোশনাল স্ট্রিপ।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">টপ ব্যাজ লেখা</label>
            <input
              type="text"
              value={specialBanner.badgeText}
              onChange={(e) => setSpecialBanner({ ...specialBanner, badgeText: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">ব্যানার শিরোনাম</label>
            <input
              type="text"
              value={specialBanner.title}
              onChange={(e) => setSpecialBanner({ ...specialBanner, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">বিস্তারিত বিবরণ</label>
            <textarea
              rows={3}
              value={specialBanner.description}
              onChange={(e) => setSpecialBanner({ ...specialBanner, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">বাটন টেক্সট</label>
            <input
              type="text"
              value={specialBanner.buttonText}
              onChange={(e) => setSpecialBanner({ ...specialBanner, buttonText: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">বাটনের লিংক</label>
            <input
              type="text"
              value={specialBanner.buttonLink}
              onChange={(e) => setSpecialBanner({ ...specialBanner, buttonLink: e.target.value })}
              placeholder="/products/sundarban-raw-honey"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#016831]"
            />
          </div>
        </div>

        {/* Live Preview Box */}
        <div className="bg-[#016831] text-white p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-[10px] text-amber-400 font-bold uppercase">{specialBanner.badgeText}</span>
            <h4 className="font-bold text-base">{specialBanner.title}</h4>
            <p className="text-xs text-amber-100/80 max-w-lg">{specialBanner.description}</p>
          </div>
          <span className="px-5 py-2.5 bg-amber-500 text-slate-950 font-bold rounded-xl text-xs whitespace-nowrap">
            {specialBanner.buttonText} →
          </span>
        </div>
      </div>

      {/* ── Bottom Save Action Bar ── */}
      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="flex items-center gap-2 px-8 py-3 bg-[#016831] hover:bg-emerald-900 text-white font-bold text-sm rounded-xl transition-all shadow-lg hover:scale-[1.02] cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4 text-[#F59E0B]" />
          <span>{loading ? 'সংরক্ষণ হচ্ছে...' : 'সব ব্যানার সেভ করুন'}</span>
        </button>
      </div>
    </div>
  );
}
