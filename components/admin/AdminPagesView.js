'use client';

import { useState, useEffect } from 'react';
import {
  FileText,
  Save,
  RotateCcw,
  ExternalLink,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  RotateCw,
  Phone,
  Mail,
  MapPin,
  Clock,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { useSiteContentStore } from '@/store/siteContentStore';
import { DEFAULT_PAGES_DATA } from '@/lib/pagesContentConfig';

export default function AdminPagesView({ showNotification }) {
  const { content, updateSection, fetchContent } = useSiteContentStore();
  const [selectedPageKey, setSelectedPageKey] = useState('refund');
  const [pagesData, setPagesData] = useState(DEFAULT_PAGES_DATA);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  useEffect(() => {
    if (content?.pages) {
      setPagesData((prev) => ({
        ...DEFAULT_PAGES_DATA,
        ...content.pages,
      }));
    }
  }, [content?.pages]);

  const currentPage = pagesData[selectedPageKey] || DEFAULT_PAGES_DATA[selectedPageKey];

  const handleFieldChange = (field, value) => {
    setPagesData((prev) => ({
      ...prev,
      [selectedPageKey]: {
        ...prev[selectedPageKey],
        [field]: value,
      },
    }));
  };

  const handleSectionChange = (index, field, value) => {
    const updatedSections = [...(currentPage.sections || [])];
    updatedSections[index] = {
      ...updatedSections[index],
      [field]: value,
    };
    handleFieldChange('sections', updatedSections);
  };

  const handleAddSection = () => {
    const newSection = {
      id: `sec-${Date.now()}`,
      title: `নতুন সেকশন শিরোনাম`,
      content: 'এখানে বিস্তারিত তথ্য লিখুন...',
    };
    handleFieldChange('sections', [...(currentPage.sections || []), newSection]);
  };

  const handleRemoveSection = (index) => {
    if (confirm('আপনি কি এই সেকশনটি মুছে ফেলতে চান?')) {
      const updated = (currentPage.sections || []).filter((_, i) => i !== index);
      handleFieldChange('sections', updated);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await updateSection('pages', pagesData);
      if (showNotification) {
        showNotification(
          `"${currentPage.name}" পেজটি সফলভাবে সেভ হয়েছে এবং লাইভ পেজে আপডেট হয়েছে! 🎉`,
          'success'
        );
      }
    } catch (err) {
      if (showNotification) {
        showNotification('পেজ সংরক্ষণে সমস্যা হয়েছে: ' + err.message, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = () => {
    if (confirm(`আপনি কি "${currentPage.name}" ডিফল্ট লেখায় ফিরিয়ে নিতে চান?`)) {
      setPagesData((prev) => ({
        ...prev,
        [selectedPageKey]: DEFAULT_PAGES_DATA[selectedPageKey],
      }));
      if (showNotification) {
        showNotification('ডিফল্ট কনটেন্ট লোড হয়েছে। সেভ করতে "সেভ করুন" বাটনে চাপ দিন।', 'success');
      }
    }
  };

  return (
    <div className="space-y-6 pb-20 sm:pb-8 animate-fadeIn">
      {/* ── Top Bar ── */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#016831] to-[#014D24] text-[#FAB116] flex items-center justify-center shadow-xs">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight flex items-center gap-2">
              <span>পেজ ও পলিসি ম্যানেজার</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                সরাসরি লাইভ
              </span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              রিটার্ন পলিসি, ব্যবহারের শর্তাবলি, গোপনীয়তা নীতি, আমাদের সম্পর্কে ও যোগাযোগ পেজ এডিট করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <a
            href={currentPage.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95"
            title="লাইভ পেজ নতুন ট্যাবে ওপেন করুন"
          >
            <Eye className="w-3.5 h-3.5 text-stone-500" />
            <span>লাইভ পেজ দেখুন</span>
            <ExternalLink className="w-3 h-3 text-stone-400" />
          </a>

          <button
            type="button"
            onClick={handleResetToDefault}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95"
            title="ডিফল্ট কনটেন্টে ফিরিয়ে নিন"
          >
            <RotateCcw className="w-3.5 h-3.5 text-stone-500" />
            <span>ডিফল্ট</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#016831] hover:bg-[#014D24] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4 text-[#FAB116]" />
            )}
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'পেজ সেভ করুন'}</span>
          </button>
        </div>
      </div>

      {/* ── Page Selector Tabs ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs font-bold">
        {[
          { key: 'refund', name: 'রিটার্ন ও রিফান্ড পলিসি', icon: RotateCw },
          { key: 'terms', name: 'ব্যবহারের শর্তাবলি', icon: FileText },
          { key: 'privacy', name: 'গোপনীয়তা নীতি', icon: ShieldCheck },
          { key: 'about', name: 'আমাদের সম্পর্কে', icon: Sparkles },
          { key: 'contact', name: 'যোগাযোগ ও সাপোর্ট', icon: Phone },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = selectedPageKey === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setSelectedPageKey(tab.key)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-[#016831] text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50 hover:text-stone-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#FAB116]' : 'text-stone-400'}`} />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* ── Active Page Editor Form ── */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="text-base font-black text-stone-900 flex items-center gap-2">
              <span>{currentPage.name} এডিটর</span>
              <span className="text-[11px] font-mono font-medium text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
                {currentPage.liveUrl}
              </span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              এখানে যেকোনো পরিবর্তন সেভ করার সাথে সাথে স্টোরফ্রন্টের সংশ্লিষ্ট পেজে লাইভ আপডেট হবে।
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddSection}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#016831] text-xs font-bold transition-all flex items-center gap-1.5 border border-emerald-200"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>নতুন ধারা / সেকশন যোগ করুন</span>
          </button>
        </div>

        {/* Page Title & Subtitle */}
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              পেজ প্রধান শিরোনাম (Page Title) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={currentPage.title || ''}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              placeholder="পেজ শিরোনাম লিখুন"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 font-bold focus:outline-none focus:border-[#016831]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              সাবটাইটেল / ভূমিকা অনুচ্ছেদ (Subtitle / Introduction)
            </label>
            <textarea
              rows={2}
              value={currentPage.subtitle || ''}
              onChange={(e) => handleFieldChange('subtitle', e.target.value)}
              placeholder="পেজের ভূমিকা বা সারসংক্ষেপ লিখুন"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#016831] resize-none"
            />
          </div>
        </div>

        {/* Policy / Page Sections List */}
        <div className="space-y-4 pt-2">
          <label className="block text-xs font-black text-stone-900 uppercase tracking-wider">
            ধারাসমূহ / বিস্তারিত সেকশন তালিকা ({currentPage.sections?.length || 0})
          </label>

          {(currentPage.sections || []).map((sec, idx) => (
            <div
              key={sec.id || idx}
              className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-3 relative group hover:border-emerald-300 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#016831] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FAB116]" />
                  <span>ধারা #{idx + 1}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveSection(idx)}
                  className="p-1 rounded-lg hover:bg-red-50 text-stone-400 hover:text-red-600 transition-colors"
                  title="এই ধারা মুছে ফেলুন"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  ধারার শিরোনাম (Section Heading)
                </label>
                <input
                  type="text"
                  value={sec.title || ''}
                  onChange={(e) => handleSectionChange(idx, 'title', e.target.value)}
                  placeholder="যেমন: ১. ডেলিভারির সময় পার্সেল যাচাই"
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-bold text-stone-900 focus:outline-none focus:border-[#016831]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  ধারার বিস্তারিত বিবরণ (Section Body)
                </label>
                <textarea
                  rows={3}
                  value={sec.content || ''}
                  onChange={(e) => handleSectionChange(idx, 'content', e.target.value)}
                  placeholder="বিস্তারিত নিয়মাবলী ও শর্তাবলি লিখুন..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs text-stone-800 leading-relaxed focus:outline-none focus:border-[#016831]"
                />
              </div>
            </div>
          ))}

          {(!currentPage.sections || currentPage.sections.length === 0) && (
            <div className="p-8 text-center border-2 border-dashed border-stone-200 rounded-xl text-stone-400 text-xs">
              কোনো সেকশন নেই। "নতুন ধারা / সেকশন যোগ করুন" বাটনে ক্লিক করে যোগ করুন।
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
